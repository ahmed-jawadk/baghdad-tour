/** Materials that only the famous places have: glazed tiles, carved brick, bronze and the face of a clock. */
import {
  atan,
  cameraPosition,
  color,
  float,
  Fn,
  fwidth,
  If,
  mix,
  normalWorld,
  positionWorld,
  reflect,
  select,
  smoothstep,
  vec2,
  vec3,
} from 'three/tsl'
import type { Texture } from 'three/webgpu'
import { TILE_PATTERNS, type TilePattern } from '../build/tile-patterns.ts'
import {
  chance,
  detail,
  lines,
  patches,
  shine,
  surfaceColour,
  type Float,
  type Vec2,
  type Vec3,
} from './parts.ts'
import { skyColour } from './sky.ts'

const NAVY = '#1c2f6e'
const GOLD = '#e2a72e'
const CREAM = '#f1e8d2'

/** 1 on a line of a certain width around zero, with an edge one pixel wide. */
const stroke = (away: Float, width: number, pixel: Float): Float =>
  smoothstep(0, pixel.max(0.0001), float(width).sub(away.abs())) as unknown as Float

/** Glazed clay: every tile a little different, and the sky mirrors in it. */
export function glazedTiles(noise: Texture): Vec3 {
  return Fn(() => {
    const place = vec2(detail.x, detail.y).toVar()
    const pixel = fwidth(place.x).max(fwidth(place.y)).toVar()
    // The number is never exact: between the corners of a triangle the graphics card rounds it a little.
    const is = (pattern: TilePattern) =>
      detail.z.sub(TILE_PATTERNS.indexOf(pattern)).abs().lessThan(0.5)
    const ground = surfaceColour.toVar()
    const navy = color(NAVY)
    const gold = color(GOLD)
    const cream = color(CREAM)
    /** Motifs fade into their average colour before they become too small to see. */
    const near = smoothstep(0.55, 0.12, pixel).toVar()

    const cell = place.floor().toVar()
    const at = place.fract().sub(0.5).toVar()
    const angle = atan(at.y, at.x)
    const away = at.length()

    If(is('plain'), () => {
      const small = place.mul(8)
      const one = chance(small.x.floor(), small.y.floor(), float(5))
      const joints = lines(place.x, float(0.125), float(0.006)).max(
        lines(place.y, float(0.125), float(0.006)),
      )
      ground.mulAssign(mix(float(1), one.mul(0.34).add(0.83), smoothstep(0.09, 0.02, pixel)))
      ground.assign(mix(ground, ground.mul(0.6), joints.mul(0.5)))
    })
    If(is('vines').or(is('curls')), () => {
      const ink = select(is('curls'), cream, navy)
      // One curling branch in every cell. Neighbours turn the other way, so together they look like one endless vine.
      const swap = cell.x.add(cell.y).mod(2).abs().mul(2).sub(1)
      const wound = away.div(0.27).sub(angle.mul(swap).div(Math.PI * 2))
      const branch = stroke(wound.fract().sub(0.5).mul(0.27), 0.042, pixel).mul(
        smoothstep(0.47, 0.44, away),
      )
      const corner = place.add(0.5).fract().sub(0.5)
      const stem = stroke(corner.length().sub(0.25), 0.034, pixel)
      const far = smoothstep(0.75, 0.2, pixel)
      ground.assign(mix(ground, ink, branch.max(stem).mul(far).add(far.oneMinus().mul(0.22))))
      const petals = (from: Float, turned: Float, count: number): Float =>
        from.mul(turned.mul(count).cos().mul(0.2).add(1)) as unknown as Float
      const open = petals(corner.length() as unknown as Float, atan(corner.y, corner.x), 4)
      const bud = petals(away as unknown as Float, angle, 3)
      const yellow = smoothstep(0.19, 0.16, open).max(smoothstep(0.13, 0.1, bud))
      // Among white vines there are fewer flowers, most of them dark blue.
      const luck = chance(place.x.add(0.5).floor(), place.y.add(0.5).floor(), float(7))
      const petal = select(is('curls').and(luck.lessThan(0.72)), navy, gold)
      const blooms = select(
        is('curls'),
        smoothstep(0.19, 0.16, open).mul(luck.greaterThan(0.45).select(1, 0)),
        yellow,
      )
      const tint = select(is('curls'), float(0.03), float(0.12))
      ground.assign(mix(ground, petal, blooms.mul(far).add(far.oneMinus().mul(tint))))
      ground.assign(mix(ground, cream, smoothstep(0.075, 0.05, open).mul(near)))
    })
    If(is('border'), () => {
      const petals = away.mul(angle.mul(4).cos().mul(-0.24).add(1))
      const link = smoothstep(0.06, 0.04, at.y.abs()).mul(smoothstep(0.3, 0.34, at.x.abs()))
      const rim = smoothstep(0.42, 0.44, at.y.abs())
      ground.assign(mix(navy, gold, smoothstep(0.36, 0.33, petals).max(link)))
      ground.assign(mix(ground, navy, smoothstep(0.17, 0.14, petals)))
      ground.assign(mix(ground, cream, smoothstep(0.09, 0.06, away).max(rim.mul(0.85))))
      ground.assign(mix(mix(navy, gold, 0.45), ground, near))
    })
    If(is('flowers'), () => {
      // Two curling stems that cross, small buds along them and one open flower in the middle.
      const wave = place.y
        .mul(Math.PI * 2)
        .sin()
        .mul(0.24)
      const stems = stroke(at.x.sub(wave), 0.03, pixel).max(stroke(at.x.add(wave), 0.03, pixel))
      const small = place.mul(3).fract().sub(0.5)
      const luck = chance(place.x.mul(3).floor(), place.y.mul(3).floor(), float(11))
      const bud = smoothstep(0.26, 0.18, small.length()).mul(select(luck.greaterThan(0.3), 1, 0))
      const petals = away.mul(angle.mul(6).cos().mul(0.16).add(1))
      const sea = color('#2a4c8e')
      const pale = mix(color('#59a9a4'), color('#d9c27c'), smoothstep(0.6, 0.62, luck))
      ground.assign(mix(sea, color('#3a9aa0'), stems.mul(0.85)))
      ground.assign(mix(ground, pale, bud.mul(0.8)))
      ground.assign(mix(ground, color('#d8b45a'), smoothstep(0.17, 0.13, petals)))
      ground.assign(mix(ground, color('#e9e0c8'), smoothstep(0.08, 0.05, away)))
      ground.assign(mix(color('#3f6f94'), ground, smoothstep(0.3, 0.07, pixel)))
    })
    If(is('garden'), () => {
      const wave = place.y
        .mul(Math.PI * 2)
        .sin()
        .mul(0.26)
      const stems = stroke(at.x.sub(wave), 0.045, pixel).max(stroke(at.x.add(wave), 0.045, pixel))
      const flower = away.mul(angle.mul(4).cos().mul(0.2).add(1))
      const painted = mix(ground, navy, stems.mul(0.8)).toVar()
      painted.assign(mix(painted, color('#2b9aa6'), smoothstep(0.21, 0.17, flower)))
      painted.assign(mix(painted, cream, smoothstep(0.09, 0.06, away)))
      ground.assign(mix(mix(ground, navy, 0.2), painted, near))
    })
    If(is('diamonds'), () => {
      // Turned by 45 degrees, so the squares stand on their corners.
      const turned = vec2(place.x.add(place.y), place.x.sub(place.y))
      const inner = turned.fract().sub(0.5).abs()
      const band = inner.x.max(inner.y)
      const brick = color('#c39a5c')
      // Mostly brick. Only a net of thin lines and the heart of every diamond are glazed.
      const net = smoothstep(0.41, 0.43, band).max(smoothstep(0.13, 0.11, band))
      const second = stroke(band.sub(0.27), 0.035, pixel)
      const pattern = mix(mix(brick, ground, net), navy, second)
      ground.assign(mix(mix(brick, ground, 0.3), pattern, near))
    })
    If(is('slanted').or(is('lozenges')).or(is('studs')), () => {
      // Two families of slanting lines. Together they make a net of lozenges that are higher than wide.
      const [rising, falling] = [place.x.add(place.y.mul(0.6)), place.x.sub(place.y.mul(0.6))]
      const brick = color('#a8834f')
      const dark = color('#4f3a2a')
      const [p, q] = [rising.fract().sub(0.5), falling.fract().sub(0.5)]
      // Single bricks, so that every line looks laid and not painted.
      const laid = smoothstep(0.1, 0.16, place.y.mul(9).fract().sub(0.5).abs().oneMinus().sub(0.5))
      const winding = stroke(p, 0.085, pixel)
      const between = stroke(p.abs().sub(0.27), 0.075, pixel).mul(laid.mul(0.6).add(0.3))
      const crossing = stroke(q, 0.06, pixel)
      const ring = p.abs().max(q.abs())
      const nested = stroke(ring.sub(0.16), 0.035, pixel).max(stroke(ring.sub(0.31), 0.035, pixel))
      const stud = smoothstep(0.17, 0.14, ring)
      const mesh = smoothstep(0.43, 0.46, ring)
      const pattern = select(
        is('slanted'),
        mix(mix(brick, dark, between), ground, winding),
        select(
          is('lozenges'),
          mix(mix(brick, dark, nested.mul(laid.mul(0.4).add(0.45))), ground, winding.max(crossing)),
          mix(mix(brick, dark, mesh.mul(0.6)), ground, stud),
        ),
      )
      ground.assign(mix(mix(mix(brick, dark, 0.16), ground, 0.14), pattern, near))
    })
    If(is('net'), () => {
      const [rising, falling] = [place.x.add(place.y), place.x.sub(place.y)]
      const ring = rising.fract().sub(0.5).abs().max(falling.fract().sub(0.5).abs())
      const mesh = smoothstep(0.4, 0.43, ring).max(smoothstep(0.1, 0.07, ring))
      const line = mix(ground, color('#3f6f6b'), 0.55)
      ground.assign(mix(mix(ground, line, 0.3), mix(ground, line, mesh), near))
    })
    If(is('zigzag'), () => {
      const wave = place.x.fract().sub(0.5).abs().mul(0.9)
      const row = place.y.add(wave).fract()
      const second = mix(navy, cream, detail.w)
      const third = mix(color('#a8714b'), ground, detail.w)
      const stripes = mix(
        ground,
        second,
        smoothstep(0.3, 0.33, row).sub(smoothstep(0.62, 0.65, row)),
      )
      const painted = mix(
        stripes,
        third,
        smoothstep(0.78, 0.81, row).sub(smoothstep(0.95, 0.98, row)),
      )
      ground.assign(mix(mix(mix(ground, second, 0.35), third, 0.15), painted, near))
    })
    const worn = patches(noise, positionWorld.xz.add(positionWorld.y), 5)
    ground.mulAssign(worn.r.mul(0.22).add(0.87))

    const view = positionWorld.sub(cameraPosition).normalize()
    const facing = view.dot(normalWorld).abs().clamp(0, 1)
    const mirror = facing.oneMinus().pow(4).mul(0.5).add(0.07)
    shine.assign(skyColour(reflect(view, normalWorld)).mul(mirror))
    return ground
  })() as unknown as Vec3
}

/** Brick with a relief, so the low sun draws its edges: eight-pointed stars, or a zigzag of short bars. */
export const carvedBrick = Fn(() => {
  const place = vec2(detail.x, detail.y)
  const pixel = fwidth(place.x).max(fwidth(place.y))
  const near = smoothstep(0.5, 0.1, pixel)
  const at = place.fract().sub(0.5).abs()
  // Two squares, one of them turned by 45 degrees, make a star.
  const upright = at.x.max(at.y)
  const turned = at.x.add(at.y).mul(0.7071)
  const star = upright.min(turned)
  const band = stroke(star.sub(0.3), 0.035, pixel)
    .max(stroke(star.sub(0.2), 0.02, pixel))
    .max(stroke(at.x.sub(at.y), 0.016, pixel).mul(smoothstep(0.3, 0.32, star)))
  const deep = smoothstep(0.17, 0.13, star).max(smoothstep(0.35, 0.4, star).mul(0.6))
  const stars = band.mul(0.24).add(0.96).sub(deep.mul(0.38))
  // Squares that stand on a corner, each with two grooves. The grooves change direction from one to the next.
  const slanted = vec2(place.x.add(place.y), place.x.sub(place.y)).mul(0.7071).toVar()
  const square = slanted.floor()
  const inside = slanted.fract()
  const across = select(square.x.add(square.y).mod(2).abs().lessThan(0.5), inside.x, inside.y)
  const groove = stroke(across.mul(2).fract().sub(0.5).div(2), 0.11, pixel)
  const bars = groove.mul(-0.36).add(1.08)
  const relief = mix(float(0.86), select(detail.z.greaterThan(0.5), bars, stars), near)
  return surfaceColour.mul(relief)
})

/** Bronze that has stood outside for decades: dark, with green runs where the rain comes down. */
export const agedBronze = (noise: Texture): Vec3 =>
  Fn(() => {
    // Rain runs down in thin, faint lines, and dust stays on everything that looks up.
    const runs = patches(noise, vec2(detail.x.mul(5), detail.y.mul(0.5)), 2)
    const spots = patches(noise, vec2(detail.x, detail.y), 3.4)
    // Statues from files know their hollows. Hands and weather keep the ridges bright, and the folds stay dark.
    const hollow = detail.z
    const open = hollow.oneMinus()
    const base = surfaceColour
      .mul(spots.r.mul(0.4).add(0.78))
      .mul(runs.g.mul(0.1).add(0.95))
      .mul(mix(float(1), float(0.34), hollow))
    const dust = smoothstep(0.35, 0.95, normalWorld.y)
      .mul(0.3)
      .add(smoothstep(0.62, 0.9, runs.r).mul(0.06))
      .mul(open)
    const view = positionWorld.sub(cameraPosition).normalize()
    const edge = view.dot(normalWorld).abs().clamp(0, 1).oneMinus().pow(3)
    const sky = skyColour(reflect(view, normalWorld))
    shine.assign(
      sky
        .mul(vec3(0.66, 0.6, 0.48))
        .mul(edge.mul(0.3).add(0.085))
        .mul(open),
    )
    return mix(base, color('#76837a'), dust)
  })() as unknown as Vec3

/** A white dial with dark numerals. `detail` runs from −1 to 1 across it. It is always twenty to five, golden hour. */
export const clockFace = Fn(() => {
  const place = vec2(detail.x, detail.y) as unknown as Vec2
  const pixel = fwidth(place.x).max(fwidth(place.y))
  const away = place.length()
  const angle = atan(place.x, place.y)
  const ink = color('#1c1d22')
  const paint = color('#eee9da').toVar()
  const ring = stroke(away.sub(0.95), 0.05, pixel).max(stroke(away.sub(0.62), 0.012, pixel))
  const hour = angle.div(Math.PI / 6)
  const aside = hour
    .sub(hour.round())
    .mul(Math.PI / 6)
    .mul(away)
  const marks = stroke(aside, 0.045, pixel)
    .mul(smoothstep(0.65, 0.67, away))
    .mul(smoothstep(0.89, 0.87, away))
  const hand = (turn: number, long: number, wide: number): Float => {
    const [s, c] = [Math.sin(turn), Math.cos(turn)]
    const along = place.x.mul(s).add(place.y.mul(c))
    const across = place.x.mul(c).sub(place.y.mul(s))
    return stroke(across as unknown as Float, wide, pixel)
      .mul(smoothstep(-0.16, -0.14, along))
      .mul(smoothstep(long, long - 0.02, along)) as unknown as Float
  }
  const [hours, minutes] = [((4 + 40 / 60) / 12) * Math.PI * 2, (40 / 60) * Math.PI * 2]
  const hands = hand(hours, 0.5, 0.05).max(hand(minutes, 0.8, 0.034))
  paint.assign(
    mix(
      paint,
      ink,
      ring
        .max(marks)
        .max(hands)
        .max(smoothstep(0.08, 0.06, away)),
    ),
  )
  return paint
})
