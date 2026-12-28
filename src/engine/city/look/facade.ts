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
import { ARCADE, FACADE } from '@/config/facade.ts'
import { BRICK_WALL, PALE_BRICK_WALL, STONE_WALL } from '@/shared/building-look.ts'
import { SHOP_PACKING } from '../build/shops.ts'
import { brickwork, stonework } from './masonry.ts'
import { agedBronze, carvedBrick, clockFace, glazedTiles } from './ornament.ts'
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
import { shanasheelWood } from './shanasheel.ts'
import { shopWindow } from './shop-window.ts'
import { skyColour, SUN_DIRECTION } from './sky.ts'

/** How bright a lamp is in the afternoon. */
export const LAMP_LIGHT = 1.5
/** Metres from the camera where a window is only a few pixels and its details stop. */
const DETAIL_UNTIL = 420

/** Like `rectangle`, but with a half circle at the top where `arched` is 1. */
const archway = Fn(([place, half, pixel, arched]: [Vec2, Vec2, Vec2, Float]) => {
  const spring = half.y.sub(half.x)
  const away = vec2(place.x, place.y.sub(spring).max(0)).length()
  const round = half.x.sub(away).div(pixel.x.max(pixel.y).max(0.0001)).add(0.5).clamp(0, 1)
  return rectangle(place, half, pixel).mul(mix(float(1), round, arched))
})

/**
 * Walls and roofs. Windows are not geometry: the shader works out for every pixel whether it looks at the wall,
 * at the side of an opening or at the glass behind it, and whether the sun gets in there.
 */
export function createFacadeMaterial(noise: Texture, goods: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'facade'
  const seed = detail.w.fract()
  const kind = detail.w.floor()
  /** At a shop, one number carries the height and what it sells. See shops.ts. */
  const packed = detail.z.div(SHOP_PACKING.code).floor()
  const height = detail.z.sub(packed.mul(SHOP_PACKING.code))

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
    const old = isSurface('old')
    const arcade = isSurface('arcade')
    const house = isSurface('house')
    const distance = positionWorld.sub(cameraPosition).length()

    const soft = patches(noise, vec2(along.add(seed.mul(90)), up), 7)
    const streaks = patches(noise, vec2(along.add(seed.mul(50)), up.mul(0.07)), 2.6)
    const base = surfaceColour.toVar()
    const covered = packed.greaterThanEqual(SHOP_PACKING.covered)
    const code = packed.mod(SHOP_PACKING.covered)
    If(kind.equal(BRICK_WALL).or(kind.equal(PALE_BRICK_WALL)), () => {
      base.assign(brickwork(along, up, surfaceColour))
    }).ElseIf(kind.equal(STONE_WALL), () => {
      base.assign(stonework(along, up, surfaceColour))
    })
    base.mulAssign(soft.r.mul(0.24).add(0.88))
    base.mulAssign(mix(streaks.g, soft.g, 0.5).mul(0.12).add(0.94))
    // Dust from the street, and dark runs below the edge of the roof.
    base.mulAssign(smoothstep(-0.2, 1.3, up).mul(0.26).add(0.74))
    base.mulAssign(
      smoothstep(0, 1.6, height.sub(up)).mul(0.16).add(0.84).max(streaks.r.mul(0.5).add(0.62)),
    )

    If(house.or(shop).or(office).or(industrial).or(old).or(arcade), () => {
      const { bays: widths } = FACADE
      const wanted = float(widths.house).toVar()
      If(office, () => {
        wanted.assign(widths.office)
      })
      If(shop, () => {
        wanted.assign(widths.shop)
      })
      If(industrial, () => {
        wanted.assign(widths.industrial)
      })
      If(old, () => {
        wanted.assign(widths.old)
      })
      If(arcade, () => {
        wanted.assign(widths.arcade)
      })
      const bays = length.div(wanted).floor().max(1)
      const bay = length.div(bays)
      const column = along.div(bay).floor()
      // Above a covered walk, the first floor begins higher.
      const start = select(arcade, float(ARCADE.height), float(0))
      const above = up.sub(start)
      const floor = above.max(0).div(FACADE.floor).floor()
      const floors = height.sub(start).sub(0.4).div(FACADE.floor).floor()
      const ground = floor.lessThan(0.5).and(arcade.not())
      const own = seed.mul(4096).floor()
      const luck = chance(column, floor, own).toVar()
      const second = chance(column.add(57), floor, own)
      const style = seed.mul(13).fract()

      // The middle of the opening in this bay, and half of its size.
      const x = along.div(bay).fract().sub(0.5).mul(bay)
      const y = above.sub(floor.mul(FACADE.floor))
      const half = vec2(mix(0.62, 1.02, style), 0.72).toVar()
      const middle = float(1.68).toVar()
      const present = luck.greaterThan(0.07).toVar()
      const arched = float(0).toVar()
      /** Wooden bars that divide the glass, and iron bars in front of the window. */
      const divided = float(0).toVar()
      const barred = select(house.and(ground), 1, 0).toVar()
      If(shop, () => {
        half.assign(vec2(mix(0.7, 1.15, style), 0.86))
        middle.assign(1.62)
      })
      If(office, () => {
        half.assign(vec2(select(style.greaterThan(0.45), bay.mul(0.5).add(0.1), 0.95), 0.82))
        middle.assign(1.78)
        present.assign(true)
      })
      If(industrial, () => {
        half.assign(vec2(bay.mul(0.36), 0.42))
        middle.assign(2.5)
      })
      If(old, () => {
        // Small and high at street level for privacy, tall upstairs.
        half.assign(select(ground, vec2(0.42, 0.5), vec2(0.5, 0.98)))
        middle.assign(select(ground, 2.15, 1.62))
        arched.assign(select(style.greaterThan(0.3).and(ground.not()), 1, 0))
        present.assign(luck.greaterThan(select(ground, 0.45, 0.08)))
        divided.assign(1)
        barred.assign(select(ground, 1, 0))
      })
      If(arcade, () => {
        half.assign(vec2(mix(0.52, 0.64, style), 1.16))
        middle.assign(1.46)
        const top = floor.greaterThan(floors.sub(1.5))
        arched.assign(select(top.and(style.greaterThan(0.5)), 1, 0))
        present.assign(true)
        divided.assign(1)
      })
      // Every house has one door to the street.
      const entrance = seed.mul(31).fract().mul(bays).floor()
      const door = ground.and(house.or(old)).and(column.equal(entrance)).toVar()
      const front = ground.and(shop).toVar()
      If(door, () => {
        half.assign(select(old, vec2(0.68, 1.3), vec2(0.62, 1.12)))
        middle.assign(select(old, 1.28, 1.1))
        arched.assign(select(old, 1, 0))
        present.assign(true)
        barred.assign(0)
        divided.assign(0)
      })
      If(front, () => {
        half.assign(vec2(bay.mul(0.5).sub(0.2), 1.38))
        middle.assign(1.42)
        present.assign(true)
      })

      const pixel = vec2(fwidth(along), fwidth(up)).toVar()
      const place = vec2(x, y.sub(middle)).toVar()
      const exists = select(present.and(floor.lessThan(floors)), 1, 0)
      const opening = archway(place, half, pixel, arched).mul(exists).toVar()

      // Al-Rashid Street: pale strips of plaster between the windows, and a moulding above every floor.
      const strip = smoothstep(0.02, 0.04, x.abs().sub(bay.mul(0.5).sub(0.2)))
      const moulding = lines(above.sub(0.08), float(FACADE.floor), float(0.12))
      base.mulAssign(select(arcade, strip.max(moulding).mul(0.16).add(0.97), 1))
      base.mulAssign(
        select(
          arcade,
          lines(above.add(0.12), float(FACADE.floor), float(0.06)).mul(0.3).oneMinus(),
          1,
        ),
      )
      // A raised edge around the windows of better houses.
      const edged = select(old.or(arcade).or(house.and(style.greaterThan(0.55))), exists, 0)
      const edge = archway(place, half.add(0.1), pixel, arched).mul(edged).mul(opening.oneMinus())
      base.mulAssign(edge.mul(select(front, 0, 0.17)).add(1))

      // Look through the opening: where does the line of sight meet the glass behind the wall?
      const view = cameraPosition.sub(positionWorld).normalize()
      const out = normalWorld
      const side = vec3(out.z, 0, out.x.negate())
      // An open shop is a whole room, and its own shader finds out how deep you look into it.
      const open = front.and(code.greaterThan(1.5)).toVar()
      const recess = select(open, 0, select(front, 0.3, FACADE.recess))
      const sideways = (ray: Vec3): Vec2 =>
        vec2(ray.dot(side), ray.y).div(ray.dot(out).max(0.08)) as unknown as Vec2
      const behind = (ray: Vec3): Vec2 => sideways(ray).mul(recess) as unknown as Vec2
      const glass = place.sub(behind(view)).toVar()
      const close = smoothstep(DETAIL_UNTIL, DETAIL_UNTIL * 0.6, distance).toVar()
      const inside = mix(float(1), archway(glass, half, pixel, arched), close).toVar()
      const sunDirection = vec3(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z)
      const sunSpot = archway(glass.add(behind(sunDirection)), half, pixel.add(0.02), arched)
      // On the shady side of a house there is no sun to block, so the opening is only a little darker.
      const facesSun = smoothstep(0, 0.2, sunDirection.dot(out))
      const sunny = mix(float(0.8), mix(0.42, 1, sunSpot), close.mul(facesSun))

      const panes = lines(glass.x, half.x.mul(0.5), float(0.018))
        .max(lines(glass.y, float(0.46), float(0.018)))
        .mul(divided)
      const frame = archway(glass, half.sub(0.07), pixel, arched)
        .mul(smoothstep(0.02, 0.05, glass.x.abs().add(select(front, 1, 0))))
        .oneMinus()
        .max(panes)
        .mul(close)
      const curtain = select(second.greaterThan(0.62), 1, 0)
      const cloth = mix(color('#8f7f68'), color('#b9b2a2'), luck)
      const room = mix(color('#1b1c1e'), cloth, curtain.mul(0.75)).toVar()
      const reflecting = float(1).toVar()
      const lamp = vec3(0).toVar()

      // Wooden shutters, closed against the heat.
      If(divided.greaterThan(0.5).and(luck.lessThan(0.36)), () => {
        const paint = select(style.greaterThan(0.4), color('#6a4c33'), color('#4f6a5e'))
        room.assign(paint.mul(lines(glass.y, float(0.075), float(0.018)).mul(0.5).oneMinus()))
        reflecting.assign(0.05)
      })
      If(door, () => {
        const paint = mix(color('#5b4230'), color('#3d5a55'), select(luck.greaterThan(0.5), 1, 0))
        const boards = lines(glass.x.add(9), float(0.31), float(0.02)).mul(0.4).oneMinus()
        const bands = lines(glass.y, float(0.62), float(0.035))
          .mul(select(old, 0.3, 0))
          .oneMinus()
        room.assign(paint.mul(boards).mul(bands))
        reflecting.assign(0.12)
      })
      If(front, () => {
        const window = shopWindow({
          ...{ place: glass, half, code, second, goods },
          slope: sideways(view).negate() as unknown as Vec2,
          shop: own.add(column),
          pixel: pixel.x.max(pixel.y),
        })
        room.assign(window.room)
        reflecting.assign(window.mirror)
        lamp.assign(window.lamp)
      })

      const facing = view.dot(out).clamp(0, 1)
      const mirror = facing.oneMinus().pow(4).mul(0.6).add(0.1).mul(reflecting)
      const sky = skyColour(reflect(view.negate(), out))
      const pane = opening.mul(inside).mul(frame.oneMinus()).toVar()

      const reveal = base.mul(0.62)
      const wood = mix(
        color('#6a4c33'),
        select(arcade, color('#6b3626'), color('#7f8a78')),
        select(style.greaterThan(select(arcade, 0.35, 0.7)), 1, 0),
      )
      const metal = mix(color('#cfc8ba'), color('#6b5a48'), style)
      const framePaint = select(front, base.mul(0.5), select(divided.greaterThan(0.5), wood, metal))
      const back = mix(room, framePaint, frame).mul(sunny)
      base.assign(mix(base, mix(reveal, back, inside), opening))

      // Iron bars stand in the wall itself, in front of the glass.
      const bars = lines(place.x.add(9.05), float(0.14), float(0.011))
        .max(lines(place.y, float(0.48), float(0.014)))
        .mul(opening)
        .mul(barred)
        .mul(close)
      const iron = select(style.greaterThan(0.5), color('#34312e'), color('#b9b2a4'))
      base.assign(mix(base, iron.mul(sunny), bars))
      pane.mulAssign(bars.oneMinus())
      shine.assign(sky.mul(mirror).add(lamp).mul(pane))

      // Shade below the ceiling line of each floor, so the storeys can be read from far away.
      base.mulAssign(
        lines(above.sub(FACADE.floor / 2), float(FACADE.floor), float(0.05))
          .mul(select(arcade, 0, 0.22))
          .oneMinus(),
      )
    })
    // Less light gets in below a ceiling, most of all right under it.
    const shade = mix(float(0.86), float(0.5), smoothstep(1, ARCADE.height, up))
    return base.mul(select(covered, shade, 1))
  })

  const concrete = Fn(() => {
    const spots = patches(noise, wrapped(normalWorld.y), 6)
    return surfaceColour.mul(spots.r.mul(0.3).add(0.8)).mul(spots.g.mul(0.16).add(0.92))
  })

  /** Boards, and a beam across them every 60 cm. */
  const beams = Fn(() => {
    const beam = lines(detail.x.add(0.2), float(0.6), float(0.09))
    const boards = lines(detail.y, float(0.18), float(0.012)).mul(0.4).oneMinus()
    return surfaceColour.mul(boards).mul(beam.mul(0.45).oneMinus())
  })

  /** Plaster vaults between dark iron beams. */
  const joists = Fn(() => {
    const every = 0.84
    const place = detail.x.add(0.3).div(every).fract().sub(0.5).abs().mul(every)
    const beam = smoothstep(0.37, 0.355, place).oneMinus()
    const vault = smoothstep(0, 0.42, place).mul(0.28).oneMinus()
    return mix(surfaceColour.mul(vault), color('#3a3029'), beam)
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
      .ElseIf(isSurface('beams'), () => {
        result.assign(beams())
      })
      .ElseIf(isSurface('joists'), () => {
        result.assign(joists())
      })
      .ElseIf(isSurface('glow'), () => {
        shine.assign(surfaceColour.mul(LAMP_LIGHT))
        result.assign(surfaceColour)
      })
      .ElseIf(isSurface('metal'), () => {
        const view = positionWorld.sub(cameraPosition).normalize()
        const sky = skyColour(reflect(view, normalWorld))
        shine.assign(sky.mul(surfaceColour).mul(0.55))
        result.assign(surfaceColour.mul(0.7))
      })
      .ElseIf(isSurface('tile'), () => {
        result.assign(glazedTiles(noise))
      })
      .ElseIf(isSurface('carved'), () => {
        result.assign(carvedBrick())
      })
      .ElseIf(isSurface('bronze'), () => {
        result.assign(agedBronze(noise))
      })
      .ElseIf(isSurface('clock'), () => {
        result.assign(clockFace())
      })
      .ElseIf(isSurface('shanasheel'), () => {
        result.assign(shanasheelWood(vec2(fwidth(detail.x), fwidth(detail.z))))
      })
      .Else(() => {
        result.assign(wall())
      })
    return result
  })()
  material.emissiveNode = shine
  return material
}
