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
    const is = (pattern: TilePattern) => detail.z.equal(TILE_PATTERNS.indexOf(pattern))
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
    If(is('vines'), () => {
      const swap = cell.x.add(cell.y).mod(2).mul(2).sub(1)
      // Two rows of rings that overlap look like one endless vine.
      const ring = stroke(away.sub(0.36), 0.055, pixel)
      const corner = place.add(0.5).fract().sub(0.5)
      const other = stroke(corner.length().sub(0.44), 0.045, pixel)
      const curl = stroke(
        at
          .sub(vec2(swap.mul(0.13), 0.1))
          .length()
          .sub(0.12),
        0.024,
        pixel,
      )
      ground.assign(
        mix(ground, navy, ring.max(other).max(curl).mul(near).add(near.oneMinus().mul(0.3))),
      )
      const leaf = smoothstep(0.17, 0.13, away.mul(angle.mul(3).add(1.57).sin().mul(0.34).add(1)))
      const heart = smoothstep(0.075, 0.05, away)
      const flower = smoothstep(0.13, 0.1, corner.length().mul(corner.x.abs().mul(2).add(0.9)))
      ground.assign(mix(ground, gold, leaf.mul(near).add(near.oneMinus().mul(0.1))))
      ground.assign(mix(ground, cream, heart.max(flower).mul(near)))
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
    If(is('diamonds'), () => {
      // Turned by 45 degrees, so the squares stand on their corners.
      const turned = vec2(place.x.add(place.y), place.x.sub(place.y))
      const inner = turned.fract().sub(0.5).abs()
      const band = inner.x.max(inner.y)
      const brick = color('#c39a5c')
      const filled = mix(brick, ground, select(band.lessThan(0.17), 1, 0))
      const pattern = mix(filled, navy, select(band.greaterThan(0.4), 1, 0))
      ground.assign(mix(mix(brick, ground, 0.35), pattern, near))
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

/** Brick that was cut into eight-pointed stars and diamonds before it was laid, so the low sun draws their edges. */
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
  const relief = mix(float(0.86), band.mul(0.24).add(0.96).sub(deep.mul(0.38)), near)
  return surfaceColour.mul(relief)
})

/** Bronze that has stood outside for decades: dark, with green runs where the rain comes down. */
export const agedBronze = (noise: Texture): Vec3 =>
  Fn(() => {
    // Rain runs down in thin, faint lines, and dust stays on everything that looks up.
    const runs = patches(noise, vec2(detail.x.mul(5), detail.y.mul(0.5)), 2)
    const spots = patches(noise, vec2(detail.x, detail.y), 3.4)
    const base = surfaceColour.mul(spots.r.mul(0.4).add(0.78)).mul(runs.g.mul(0.2).add(0.9))
    const dust = smoothstep(0.35, 0.95, normalWorld.y)
      .mul(0.4)
      .add(smoothstep(0.62, 0.9, runs.r).mul(0.16))
    const view = positionWorld.sub(cameraPosition).normalize()
    const edge = view.dot(normalWorld).abs().clamp(0, 1).oneMinus().pow(3)
    const sky = skyColour(reflect(view, normalWorld))
    shine.assign(sky.mul(vec3(0.62, 0.6, 0.5)).mul(edge.mul(0.3).add(0.06)))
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
