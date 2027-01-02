import type { Ring } from '@/engine/city/build/lathe.ts'
import type { Facade, Opening } from '../kit/facade.ts'
import { addHall, addRope, block, longest, wallsFacing } from '../kit/hall.ts'
import { addMinaret, type Minaret } from '../kit/minaret.ts'
import { BORDER, CAP, EDGE, GLAZED, IRON, SHADE, WOOD } from '../kit/old-brick.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, archedOpening, DARK_GLASS, DARK_ROOM } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, carved, smooth, tiles } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#cdb27a', 0.35)
const LATTICE = carved('#c4a468', 0.42)
const DOME = brick('#b7935f', 0.5)
const ROOF = smooth('#c6b48d')
const GREEN = smooth('#2c4539')

/** Measured in two photos. The distances between the domes on the map give the scale. */
const UP = { wall: 7.85, hall: 9, tip: 12.6 } as const
/** The gate stands at the right end of the long wall, and five tall arches fill the rest. */
const GATE = { from: 0.5, wide: 5.6, bays: 5 } as const
/** World metres. Not on the map: it stands behind the gate, on the other side of the courtyard. */
const PLACE = { x: -2027.6, y: 1562.6 } as const
const MINARET: Minaret = {
  ...{ foot: 7.4, galleries: [{ comb: 17.4, floor: 19.2, rail: 20.5, radius: 1.85 }] },
  ...{ radii: [1.2, 1.05], neck: 24.4, cap: 25.3, tip: 27.2, band: 0.9 },
  stuff: {
    ...{ shaft: tiles('lozenges', '#5f7f7c', 0.8), upper: tiles('lozenges', '#9a4f35', 0.75) },
    ...{ band: BORDER, comb: SHADE, shade: GLAZED, rail: tiles('border', '#4c8f8d', 0.9) },
    ...{ collar: BORDER, cap: CAP, finial: IRON },
  },
}

/** جامع السراي: a long wall of pale brick across the street from القشلة, and ten pointed domes above it. */
export const buildSarai: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-0.41, -0.91], main)
  const own = model.localRing(ring)
  const walls = addHall(model, own, {
    ...{ high: UP.wall, wall: BRICK, edge: EDGE, roof: ROOF },
    openings: (wall) => openings(wall, isStreet(wall)),
  })
  const street = longest(wallsFacing(walls))
  for (const wall of walls) {
    wall.raised([rectangle(0, UP.wall - 0.95, wall.length, UP.wall - 0.3)], 0, 0.06, LATTICE)
    if (wall !== street) continue
    addBays(wall)
    addGate(wall, model.into(near))
  }

  const domes = site.rounds.map((r) => ({ ...r, at: model.local(r.x, r.y) }))
  const large = domes.filter(({ radius }) => radius > 2.5)
  const small = domes.filter(({ radius }) => radius <= 2.5)
  const [rights, fronts] = [large.map(({ at }) => at[0]), large.map(({ at }) => at[1])]
  const sides = [
    ...[Math.min(...rights) - 3.5, Math.min(...fronts) - 3.5],
    ...[Math.max(...rights) + 3.5, Math.max(...fronts) + 3.4],
  ] as const
  const [left = 0, back = 0, right = 0, front = 0] = sides
  const frame = { foot: UP.wall - 0.2, high: UP.hall, wall: BRICK, edge: EDGE, roof: ROOF }
  addHall(model, block(left, back, right, front), frame)
  for (const { at, radius } of large) addPointedDome(model, at, radius, UP.hall)
  for (const { at, radius } of small) addPointedDome(model, at, radius, UP.wall - 0.05)
  const minaret = model.local(PLACE.x, PLACE.y)
  addMinaret(model, model.into(near), minaret, MINARET)
  return [
    { ring, foot: -0.5, top: UP.wall },
    blockOf(model, [left, back, right, front], UP.wall, UP.hall),
    ...large.map(({ at, radius }) => roundOf(model, at, radius * 0.85, UP.hall, UP.tip)),
    roundOf(model, minaret, 1.25, UP.wall, MINARET.tip),
  ]
}

/** Its front, where along runs from the far end to the gate. */
const isStreet = (wall: Facade): boolean => {
  const [from, to] = [wall.place(0, 0, 0), wall.place(0, 0, 1)]
  return wall.length > 30 && to[1] - from[1] > 0.85
}

const gateAt = (wall: Facade): number => wall.length - GATE.from - GATE.wide / 2

const bays = (wall: Facade): number[] => {
  const room = wall.length - GATE.from - GATE.wide
  return Array.from({ length: GATE.bays }, (_, i) => ((i + 0.5) * room) / GATE.bays)
}

const niche = (middle: number): Arch => ({
  ...{ middle, width: 2.7, foot: -0.3, spring: 3.9, top: 5.9 },
})
const gateArch = (middle: number): Arch => ({
  ...{ middle, width: 3.3, foot: -0.3, spring: 4.1, top: 6.4 },
})

function openings(wall: Facade, street: boolean): Opening[] {
  if (!street) return []
  return [
    ...bays(wall).map((middle) => archedOpening(niche(middle), 0.85, EDGE, BRICK)),
    archedOpening(gateArch(gateAt(wall)), 1.7, EDGE, BRICK),
  ]
}

/** In every arch an upper window with a grille, a field of cut brick, and a low window. */
function addBays(wall: Facade): void {
  for (const middle of bays(wall)) {
    // A thin step in the brick frames the head of every arch.
    for (const side of [-1.9, 1.78])
      wall.raised([rectangle(middle + side, 3.9, middle + side + 0.12, 6.35)], 0, 0.05, EDGE)
    wall.raised([rectangle(middle - 1.9, 6.35, middle + 1.9, 6.47)], 0, 0.05, EDGE)
    addArchFrame(wall, niche(middle), 0.12, 0.05, EDGE)
    const upper: Arch = { middle, width: 1, foot: 3.5, spring: 4.6, top: 5.2 }
    wall.sheet([arch(upper)], DARK_GLASS, -0.82)
    addArchFrame(wall, upper, 0.08, -0.76, EDGE)
    wall.raised([rectangle(middle - 0.5, 2.5, middle + 0.5, 3.4)], -0.85, -0.79, LATTICE)
    const low: Arch = { middle, width: 1, foot: 0.25, spring: 1.8, top: 2.2, style: 'segment' }
    wall.sheet([arch(low)], DARK_ROOM, -0.82)
    addArchFrame(wall, low, 0.1, -0.76, EDGE)
  }
}

/** A deep arch with a rope of stone around it, tall carved fields on both sides, and a wooden door. */
function addGate(wall: Facade, near: Shaper): void {
  const middle = gateAt(wall)
  const half = GATE.wide / 2
  const shape = gateArch(middle)
  const outer = rectangle(middle - half, -0.4, middle + half, UP.wall + 0.25)
  wall.raised([outer, arch({ ...shape, width: 3.7, top: 6.75 })], -0.1, 0.12, LATTICE)
  addArchFrame(wall, shape, 0.2, 0.14, EDGE)
  for (const side of [-1, 1]) {
    const along = middle + side * (half - 0.42)
    wall.raised([rectangle(along - 0.42, 0, along + 0.42, 1)], 0, 0.2, EDGE)
    for (const edge of [-0.42, 0.34])
      wall.raised([rectangle(along + edge, 1, along + edge + 0.08, UP.wall - 0.6)], 0, 0.2, EDGE)
    wall.raised([rectangle(along - 0.42, 3, along + 0.42, 3.15)], 0, 0.2, EDGE)
  }
  wall.raised([rectangle(middle - half, UP.wall - 0.6, middle + half, UP.wall + 0.3)], 0, 0.2, EDGE)
  const door: Arch = { middle, width: 2, foot: -0.3, spring: 2.5, top: 2.9, style: 'segment' }
  wall.sheet([arch(door)], WOOD, -1.64)
  addArchFrame(wall, door, 0.14, -1.58, WOOD)
  wall.raised([rectangle(middle - 1.4, 3.15, middle + 1.4, 3.95)], -1.7, -1.6, LATTICE)
  // Rows of small niches fill the head of the arch, each one a step further out.
  for (const [row, count] of [4, 3, 2].entries())
    for (let i = 0; i < count; i++) {
      const at = middle + (i - (count - 1) / 2) * 0.78
      const foot = 4.1 + row * 0.62
      const cell: Arch = { middle: at, width: 0.6, foot, spring: foot + 0.25, top: foot + 0.58 }
      const out = -1.45 + row * 0.38
      wall.raised([rectangle(at - 0.39, foot - 0.04, at + 0.39, foot + 0.62)], -1.7, out, EDGE)
      wall.sheet([arch(cell)], SHADE, out + 0.01)
    }
  const line = arch({ ...shape, width: 3.5, top: 6.55 })
  // The outline begins with its two feet. The rope starts at the right one and ends at the left one.
  addRope(wall, near, [...line.slice(2), ...line.slice(0, 2)], 0.13, 0.2, EDGE)
}

/** Round and upright at its foot, with a low straight cone on top and four small windows. */
function addPointedDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
  up: number,
): void {
  const size = radius / 3.09
  const outline: Ring[] = (
    [
      [0, 2.94],
      [0.55, 3.07],
      [1.05, 3.08],
      [1.5, 2.92],
      [1.95, 2.52],
      [2.4, 1.94],
      [3, 1.06],
      [3.6, 0.01],
    ] as const
  ).map(([high, wide]) => [high * size, wide * size])
  model.turned([right, front, up], outline, 32, DOME)
  model.rod([right, front, up + 3.5 * size], [right, front, up + 3.95 * size], 0.03, IRON)
  for (let side = 0; side < 4; side++) {
    const turned = model.at(right, front, Math.PI / 4 + (side * Math.PI) / 2)
    const wide = 0.27 * size
    const face = (out: number, grow: number): [number, number, number][] => [
      [wide + grow, out, up + 0.12],
      [wide + grow, out, up + 0.78 * size + grow],
      [0, out, up + 1.15 * size + grow * 1.5],
      [-wide - grow, out, up + 0.78 * size + grow],
      [-wide - grow, out, up + 0.12],
    ]
    turned.face(face(3.1 * size, 0.07), EDGE)
    turned.face(face(3.12 * size, 0), GREEN)
  }
}
