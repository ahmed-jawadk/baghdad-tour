import { MeshLambertNodeMaterial, type Texture } from 'three/webgpu'
import {
  cameraPosition,
  color,
  float,
  Fn,
  fwidth,
  If,
  mix,
  normalWorld,
  positionLocal,
  positionWorld,
  reflect,
  select,
  smoothstep,
  vec2,
  vec3,
} from 'three/tsl'
import { FACADE } from '@/config/city.ts'
import { BRICK_WALL } from '@/shared/building-look.ts'
import {
  chance,
  detail,
  isSurface,
  lines,
  patches,
  rectangle,
  shine,
  surfaceColour,
  wrapped,
  type Float,
  type Vec2,
  type Vec3,
} from './parts.ts'
import { skyColour, SUN_DIRECTION } from './sky.ts'

/** Metres from the camera where a window is only a few pixels and its details stop. */
const DETAIL_UNTIL = 420

/** Bricks of 24 × 7.5 cm with pale joints. From further away only a warm, uneven wall is left. */
const brickwork = Fn(([along, up, colour]: [Float, Float, Vec3]) => {
  const row = up.div(0.075).floor()
  const shifted = along.add(row.mod(2).mul(0.12))
  const one = chance(shifted.div(0.24).floor(), row, float(3))
  const joints = lines(up, float(0.075), float(0.008)).max(
    lines(shifted, float(0.24), float(0.008)),
  )
  const near = smoothstep(0.09, 0.02, fwidth(up))
  const brick = colour.mul(mix(float(1), one.mul(0.3).add(0.84), near))
  return mix(brick, vec3(0.6, 0.53, 0.42), joints.mul(0.45))
})

/**
 * Walls and roofs. Windows are not geometry: the shader works out for every pixel whether it looks at the wall,
 * at the side of an opening or at the glass behind it, and whether the sun gets in there.
 */
export function createFacadeMaterial(noise: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'facade'
  const seed = detail.w.fract()
  const kind = detail.w.floor()
  const height = detail.z

  const roof = Fn(() => {
    const large = patches(noise, positionWorld.xz.add(seed.mul(400)), 19)
    const small = patches(noise, positionWorld.xz, 3.1)
    const tiled = seed.fract().mul(7).fract().greaterThan(0.45)
    const joints = lines(detail.x, float(0.8), float(0.025)).max(
      lines(detail.y, float(0.8), float(0.025)),
    )
    const worn = surfaceColour.mul(large.r.mul(0.42).add(0.74)).mul(small.g.mul(0.2).add(0.9))
    // Dark marks where water stands after rain.
    const stains = smoothstep(0.62, 0.86, large.r.mul(0.6).add(small.r.mul(0.4)))
    const dusty = mix(worn, worn.mul(0.66), stains.mul(0.6))
    return dusty.mul(select(tiled, joints.mul(0.3).oneMinus(), float(1)))
  })

  const wall = Fn(() => {
    const [along, up] = [detail.x, positionLocal.y]
    const length = detail.y
    const shop = isSurface('shop')
    const office = isSurface('office')
    const industrial = isSurface('industrial')
    const distance = positionWorld.sub(cameraPosition).length()

    const soft = patches(noise, vec2(along.add(seed.mul(90)), up), 7)
    const streaks = patches(noise, vec2(along.add(seed.mul(50)), up.mul(0.07)), 2.6)
    const base = surfaceColour.toVar()
    If(kind.equal(BRICK_WALL), () => {
      base.assign(brickwork(along, up, surfaceColour))
    })
    base.mulAssign(soft.r.mul(0.24).add(0.88))
    base.mulAssign(mix(streaks.g, soft.g, 0.5).mul(0.12).add(0.94))
    // Dust from the street, and dark runs below the edge of the roof.
    base.mulAssign(smoothstep(-0.2, 1.3, up).mul(0.26).add(0.74))
    base.mulAssign(
      smoothstep(0, 1.6, height.sub(up)).mul(0.16).add(0.84).max(streaks.r.mul(0.5).add(0.62)),
    )

    const windowed = isSurface('house').or(shop).or(office).or(industrial)
    If(windowed, () => {
      const wanted = select(
        office,
        FACADE.bays.office,
        select(
          shop,
          FACADE.bays.shop,
          select(industrial, FACADE.bays.industrial, FACADE.bays.house),
        ),
      )
      const bays = length.div(wanted).floor().max(1)
      const bay = length.div(bays)
      const column = along.div(bay).floor()
      const floor = up.max(0).div(FACADE.floor).floor()
      const floors = height.sub(0.4).div(FACADE.floor).floor()
      const ground = floor.lessThan(0.5)
      const own = seed.mul(4096).floor()
      const luck = chance(column, floor, own).toVar()
      const second = chance(column.add(57), floor, own)
      const style = seed.mul(13).fract()

      // The middle of the opening in this bay, and half of its size.
      const x = along.div(bay).fract().sub(0.5).mul(bay)
      const y = up.sub(floor.mul(FACADE.floor))
      const half = vec2(0.62, 0.72).toVar()
      const middle = float(1.68).toVar()
      const present = luck.greaterThan(0.07).toVar()
      If(shop, () => {
        half.assign(vec2(mix(0.7, 1.15, style), 0.86))
        middle.assign(1.62)
      })
      If(office, () => {
        half.assign(vec2(select(style.greaterThan(0.45), bay.mul(0.5).add(0.1), 0.95), 0.82))
        middle.assign(1.78)
        present.assign(luck.greaterThan(-1))
      })
      If(industrial, () => {
        half.assign(vec2(bay.mul(0.36), 0.42))
        middle.assign(2.5)
      })
      const door = ground.and(isSurface('house')).and(second.lessThan(0.34)).toVar()
      const front = ground.and(shop).toVar()
      If(door, () => {
        half.assign(vec2(0.62, 1.12))
        middle.assign(1.1)
        present.assign(luck.greaterThan(-1))
      })
      If(front, () => {
        half.assign(vec2(bay.mul(0.5).sub(0.2), 1.38))
        middle.assign(1.42)
        present.assign(luck.greaterThan(-1))
      })

      const pixel = vec2(fwidth(along), fwidth(up)).toVar()
      const place = vec2(x, y.sub(middle)).toVar()
      const opening = rectangle(place, half, pixel)
        .mul(select(present.and(floor.lessThan(floors)), 1, 0))
        .toVar()

      // Look through the opening: where does the line of sight meet the glass behind the wall?
      const view = cameraPosition.sub(positionWorld).normalize()
      const out = normalWorld
      const side = vec3(out.z, 0, out.x.negate())
      const recess = select(front, 0.75, FACADE.recess)
      const behind = (ray: Vec3): Vec2 =>
        vec2(ray.dot(side), ray.y).div(ray.dot(out).max(0.08)).mul(recess)
      const glass = place.sub(behind(view)).toVar()
      const close = smoothstep(DETAIL_UNTIL, DETAIL_UNTIL * 0.6, distance).toVar()
      const inside = mix(float(1), rectangle(glass, half, pixel), close).toVar()
      const sunDirection = vec3(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z)
      const sunSpot = rectangle(glass.add(behind(sunDirection)), half, pixel.add(0.02))
      // On the shady side of a house there is no sun to block, so the opening is only a little darker.
      const facesSun = smoothstep(0, 0.2, sunDirection.dot(out))
      const sunny = mix(float(0.8), mix(0.42, 1, sunSpot), close.mul(facesSun))

      const frame = rectangle(glass, half.sub(0.07), pixel)
        .mul(smoothstep(0.02, 0.05, glass.x.abs().add(select(front, 1, 0))))
        .oneMinus()
        .mul(close)
      const curtain = select(second.greaterThan(0.62), 1, 0)
      const cloth = mix(color('#8f7f68'), color('#b9b2a2'), luck)
      const room = mix(color('#1b1c1e'), cloth, curtain.mul(0.75)).toVar()
      const reflecting = float(1).toVar()
      const lamp = vec3(0).toVar()

      If(door, () => {
        const paint = mix(color('#5b4230'), color('#3d5a55'), select(luck.greaterThan(0.5), 1, 0))
        room.assign(paint.mul(lines(glass.x.add(9), float(0.31), float(0.02)).mul(0.4).oneMinus()))
        reflecting.assign(0.12)
      })
      If(front, () => {
        const ribs = glass.y.mul(56).sin().mul(0.13).add(0.9)
        const metal = mix(
          mix(color('#8d8f8c'), color('#5f7a86'), select(second.greaterThan(0.6), 1, 0)),
          color('#7c6a4f'),
          select(second.lessThan(0.22), 1, 0),
        )
        const open = luck.greaterThan(0.42)
        // A shaded room with shelves of small goods. Only soft spots of colour, because nobody can read them from the street.
        const shelf = glass.y.add(1.4).div(0.46)
        const item = glass.x.div(0.17).add(shelf.floor().mul(3.7))
        const pick = chance(item.floor(), shelf.floor(), own.add(column))
        const kindOf = chance(item.div(4).floor(), shelf.floor(), own.add(column).add(11))
        const wares = mix(
          mix(color('#8a6a4a'), color('#a8a08c'), kindOf),
          mix(color('#6d3c30'), color('#4d6a68'), pick),
          select(kindOf.greaterThan(0.72), 0.7, 0.15),
        )
        const filled = shelf.fract().lessThan(pick.mul(0.4).add(0.45))
        const seen = smoothstep(0.12, 0.03, fwidth(glass.x)).mul(close)
        const shelves = mix(float(0.42), select(filled, pick.mul(0.35).add(0.5), 0.14), seen)
        const deep = smoothstep(half.x, half.x.mul(0.35), glass.x.abs()).mul(0.5).add(0.5)
        const goods = wares.mul(shelves).mul(deep)
        const lit = smoothstep(-1.5, 1.2, glass.y).mul(0.6).add(0.4)
        room.assign(select(open, goods.mul(0.8), metal.mul(ribs)))
        reflecting.assign(select(open, 0.45, 0.1))
        lamp.assign(select(open, goods.mul(color('#ffc98a')).mul(lit).mul(0.5), vec3(0)))
      })

      const facing = view.dot(out).clamp(0, 1)
      const mirror = facing.oneMinus().pow(4).mul(0.6).add(0.1).mul(reflecting)
      const sky = skyColour(reflect(view.negate(), out))
      const pane = opening.mul(inside).mul(frame.oneMinus())

      const reveal = base.mul(0.62)
      const framePaint = select(
        front,
        base.mul(0.5),
        mix(color('#cfc8ba'), color('#6b5a48'), style),
      )
      const back = mix(room, framePaint, frame).mul(sunny)
      base.assign(mix(base, mix(reveal, back, inside), opening))
      shine.assign(sky.mul(mirror).add(lamp).mul(pane))

      // A painted board above every shop. Real signs with Arabic writing come later.
      const board = rectangle(vec2(x, up.sub(3.13)), vec2(bay.mul(0.5).sub(0.06), 0.24), pixel).mul(
        select(front, 1, 0),
      )
      const paints = mix(
        mix(color('#7e3a2c'), color('#2f5f5b'), select(second.greaterThan(0.4), 1, 0)),
        color('#c7a45c'),
        select(second.greaterThan(0.72), 1, 0),
      )
      base.assign(mix(base, paints.mul(soft.g.mul(0.3).add(0.75)), board.mul(0.9)))
      // Shade below the ceiling line of each floor, so the storeys can be read from far away.
      base.mulAssign(
        lines(up.sub(FACADE.floor / 2), float(FACADE.floor), float(0.05))
          .mul(0.22)
          .oneMinus(),
      )
    })
    return base
  })

  const concrete = Fn(() => {
    const spots = patches(noise, wrapped(normalWorld.y), 6)
    return surfaceColour.mul(spots.r.mul(0.3).add(0.8)).mul(spots.g.mul(0.16).add(0.92))
  })

  material.colorNode = Fn(() => {
    shine.assign(vec3(0))
    const result = vec3(0).toVar()
    If(isSurface('roof'), () => {
      result.assign(roof())
    })
      .ElseIf(isSurface('concrete'), () => {
        result.assign(concrete())
      })
      .Else(() => {
        result.assign(wall())
      })
    return result
  })()
  material.emissiveNode = shine
  return material
}
