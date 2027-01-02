import { at } from '@/shared/outline.ts'
import { Facade, facadesOf } from '../kit/facade.ts'
import { rectangle } from '../kit/outlines.ts'
import { addParapet, DARK_GLASS, DARK_ROOM } from '../kit/parts.ts'
import { addRoundWall, type Gap } from '../kit/round-wall.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, smooth } from '../kit/stuff.ts'
import { outlineOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#cdb48c', 0.5)
const PLAIN = smooth('#bda47d')
const CORNICE = smooth('#a8906d')
const FRAME = smooth('#8b7a62')
const SHUTTER = smooth('#9a8c76')
const SLAB = smooth('#cfc8ba')
const WHITE = smooth('#dedbd2')
const SHOP = smooth('#6a5b4c')
const ROOF = smooth('#b9ab94')

/** Read from the photo of the corner, with floors of 3.4 m as the scale. Right to about 10%. */
const UP = { canopy: 4.8, wall: 20.4, garden: 23.3 } as const
const FLOOR = { first: 6.9, high: 3.4, count: 4, window: 2 } as const
/** Radius of the corner that turns from ساحة التحرير to شارع السعدون. */
const CORNER = 7
const PITCH = 3.9
/** Metres that the canopy stands out, and that the top floor stands back. */
const OUT = 2
const BACK = 4.2

const sills = Array.from({ length: FLOOR.count }, (_, i) => FLOOR.first + i * FLOOR.high)

interface Corner {
  readonly middle: readonly [right: number, front: number]
  readonly from: number
  readonly sweep: number
  /** Where the straight walls end and begin. */
  readonly start: readonly [number, number]
  readonly end: readonly [number, number]
}

/** عمارة مرجان: a curved front of sand-coloured brick at ساحة التحرير, and a garden on its roof. */
export const buildMarjanBuilding: ModelBuilder = (site, { main }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-0.69, 0.72], main)
  const own = model.localRing(ring)
  const walls = facadesOf(model, own)
  const long = walls.filter((wall) => wall.length > 12)
  // The two walls beside the curve look at the square and at شارع السعدون. The others look at small streets.
  const curve = walls.findIndex((wall) => wall.length < 12)
  const count = walls.length
  const before = walls[(curve + count - 1) % count]
  const after = walls.slice(curve).find((wall) => wall.length > 12) ?? walls[0]
  if (!before || !after) throw new Error('عمارة مرجان has lost its curved corner on the map')
  const corner = roundCorner(before, after)
  const [first, last] = [
    new Facade(model, point(before, 0), corner.start),
    new Facade(model, corner.end, point(after, after.length)),
  ]
  for (const wall of [first, last]) addFront(wall)
  addCurve(model, corner)
  const sides = long.filter((wall) => wall !== before && wall !== after)
  for (const wall of sides) addSide(wall)

  const outline = withCorner(own, walls, corner)
  model.plate([outline], UP.wall - 0.5, ROOF)
  addCanopy(model, [first, last], corner)
  addGarden(model, [first, last, ...sides], corner)
  const solid = model.worldRing(outline)
  return [{ ring: solid, foot: -0.5, top: UP.wall }]
}

const point = (wall: Facade, along: number): [number, number] => {
  const [right, front] = wall.place(along, 0, 0)
  return [right, front]
}

/** A quarter of a circle that touches both walls. */
function roundCorner(before: Facade, after: Facade): Corner {
  const [a, b] = [before.place(0, 0, 0), before.place(1, 0, 0)]
  const [c, d] = [after.place(0, 0, 0), after.place(1, 0, 0)]
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]]
  // Where both walls would meet.
  const along = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / (ux * vy - uy * vx)
  const bend = Math.acos(Math.min(1, Math.max(-1, ux * vx + uy * vy)))
  const reach = CORNER * Math.tan(bend / 2)
  const [x, y] = [a[0] + ux * along, a[1] + uy * along]
  const start = [x - ux * reach, y - uy * reach] as const
  const inside = before.place(along - reach, 0, -CORNER)
  const middle = [inside[0], inside[1]] as const
  const from = Math.atan2(-(start[1] - middle[1]), start[0] - middle[0])
  return { middle, from, sweep: bend, start, end: [x + vx * reach, y + vy * reach] }
}

/** The outline of the map with the round corner in place of its short walls. */
function withCorner(own: readonly number[], walls: readonly Facade[], corner: Corner): number[] {
  const { middle, from, sweep } = corner
  const arc = Array.from({ length: 11 }, (_, i) => from + (sweep * i) / 10).flatMap((angle) => [
    middle[0] + Math.cos(angle) * CORNER,
    middle[1] - Math.sin(angle) * CORNER,
  ])
  const straight = walls.flatMap((wall, i) => {
    const starts = wall.length > 12
    const wasLong = (walls[(i + walls.length - 1) % walls.length]?.length ?? 0) > 12
    // A corner of the map stays when both of its walls are long.
    if (starts && wasLong) return [at(own, i * 2), at(own, i * 2 + 1)]
    return !starts && wasLong ? arc : []
  })
  return straight
}

/** Windows with their shutters, and one small vent beside each of them: left on one floor, right on the next. */
function addFront(wall: Facade): void {
  const { length } = wall
  const count = Math.max(1, Math.round(length / PITCH))
  const middles = Array.from({ length: count }, (_, i) => ((i + 0.5) / count) * length)
  const shape = (middle: number, sill: number): number[] =>
    rectangle(middle - 0.8, sill, middle + 0.8, sill + FLOOR.window)
  wall.wall(
    rectangle(0, UP.canopy, length, UP.wall),
    sills.flatMap((sill) =>
      middles.map((middle) => ({
        ...{ shape: shape(middle, sill), deep: 0.35, side: FRAME, back: DARK_GLASS },
      })),
    ),
    BRICK,
  )
  for (const [floor, sill] of sills.entries())
    for (const middle of middles) {
      wall.box(middle, sill - 0.12, 0, [1.85, 0.1, 0.12], CORNICE)
      for (const side of [-1, 1])
        wall.box(middle + side * 0.68, sill + 0.05, -0.3, [0.24, 0.34, 1.9], SHUTTER)
      wall.box(
        middle + (floor % 2 ? 1.3 : -1.3),
        sill + 1.25,
        0,
        [0.36, 0.03, 0.36],
        floor % 2 ? FRAME : DARK_ROOM,
      )
    }
  // Low windows light the upper half of the shops, just above the canopy.
  for (const middle of middles) wall.box(middle, UP.canopy + 0.75, 0, [1.9, 0.04, 0.6], DARK_ROOM)
  wall.raised([rectangle(0, UP.wall - 0.25, length, UP.wall + 0.15)], -0.4, 0.3, CORNICE)
  addShops(wall)
}

const GAP = 0.8 / CORNER

function addCurve(model: Shaper, { middle, from, sweep }: Corner): void {
  const gaps = [1, 3, 5].map((k): Gap => {
    const angle = from + (sweep * k) / 6
    return [angle - GAP, angle + GAP]
  })
  addRoundWall(model, middle, {
    ...{ radius: CORNER, foot: UP.canopy, top: UP.wall, from, sweep, deep: 0.35 },
    rows: sills.map((sill) => ({ sill, head: sill + FLOOR.window, gaps })),
    ...{ stuff: BRICK, glass: DARK_GLASS },
  })
  const band = (up: number, high: number, radius: number, stuff: typeof BRICK): void =>
    model.turned(
      [...middle, up],
      [
        [0, radius],
        [high, radius],
        [high + 0.01, radius - 0.7],
      ],
      12,
      stuff,
      { from, sweep },
    )
  band(UP.wall - 0.25, 0.4, CORNER + 0.3, CORNICE)
  const shops = [1, 3, 5].map((k): Gap => {
    const angle = from + (sweep * k) / 6
    return [angle - sweep * 0.14, angle + sweep * 0.14]
  })
  addRoundWall(model, middle, {
    ...{ radius: CORNER - 0.6, foot: -0.4, top: UP.canopy, from, sweep, deep: 0.1 },
    ...{ rows: [{ sill: 0.35, head: 3.05, gaps: shops }], stuff: SHOP, glass: DARK_GLASS },
  })
}

/** Glass shops between narrow pillars, in the shade of the canopy. */
function addShops(wall: Facade): void {
  const { length } = wall
  wall.sheet([rectangle(0, -0.4, length, UP.canopy)], SHOP, -0.6)
  const count = Math.max(1, Math.round(length / 4.2))
  for (let i = 0; i < count; i++) {
    const middle = ((i + 0.5) / count) * length
    wall.box(middle, 0.35, -0.58, [(length / count) * 0.8, 0.06, 2.7], DARK_GLASS)
    wall.box(middle, 3.2, -0.58, [(length / count) * 0.84, 0.3, 0.9], i % 2 ? WHITE : CORNICE)
  }
  for (let i = 0; i <= count; i++) {
    const along = Math.min(length - 0.25, Math.max(0.25, (i / count) * length))
    wall.box(along, -0.4, -0.6, [0.45, 0.6, UP.canopy + 0.4], PLAIN)
  }
}

/** On the small streets every floor has wide windows that lie back below a thin slab. */
function addSide(wall: Facade): void {
  const { length } = wall
  const bays = Math.max(1, Math.round((length - 3) / 7))
  const wide = (length - 3) / bays
  const shapes = sills.flatMap((sill) =>
    Array.from({ length: bays }, (_, i) => {
      const middle = 1.5 + (i + 0.5) * wide
      return rectangle(middle - wide * 0.38, sill, middle + wide * 0.38, sill + FLOOR.window)
    }),
  )
  wall.wall(
    rectangle(0, UP.canopy, length, UP.wall),
    shapes.map((shape) => ({ shape, deep: 1, side: FRAME, back: DARK_GLASS })),
    PLAIN,
  )
  for (const shape of shapes) {
    const [left = 0, sill = 0, right = 0] = shape
    const [middle, width] = [(left + right) / 2, right - left]
    wall.box(middle, sill + FLOOR.window, 0, [width + 0.5, 0.55, 0.1], SLAB)
    for (const share of [-0.25, 0, 0.25])
      wall.box(middle + width * share, sill, -0.95, [0.12, 0.08, FLOOR.window], FRAME)
  }
  addParapet(wall, UP.wall - 0.25, 0.4, CORNICE, 0.2)
  addShops(wall)
}

/** A flat slab of concrete runs around both streets and the corner, above the shops. */
function addCanopy(
  model: Shaper,
  [first, last]: readonly [Facade, Facade],
  { middle, from, sweep }: Corner,
): void {
  const [low, high] = [UP.canopy, UP.canopy + 0.28]
  for (const wall of [first, last])
    wall.box(wall.length / 2, low, -0.65, [wall.length, OUT + 0.65, high - low], SLAB)
  const rim = [
    [-0.01, CORNER - 0.7],
    [0, CORNER + OUT],
    [high - low, CORNER + OUT],
    [high - low + 0.01, CORNER - 0.1],
  ] as const
  model.turned([...middle, low], rim, 12, SLAB, { from, sweep })
}

/** The fifth floor stands back behind a garden, below an open frame of concrete. */
function addGarden(model: Shaper, walls: readonly Facade[], { middle, from, sweep }: Corner): void {
  const [first, last, ...sides] = walls
  if (!first || !last) return
  const { wall: foot, garden: top } = UP
  const along = (wall: Facade, out: number, share: number): [number, number] => {
    const [right, front] = wall.place(wall.length * share, 0, out)
    return [right, front]
  }
  const beam = (a: readonly [number, number], b: readonly [number, number]): void =>
    model.rod([...a, top], [...b, top], 0.13, WHITE, 4)
  for (const wall of [first, last]) {
    const count = Math.round(wall.length / PITCH)
    for (let i = 0; i <= count; i++) {
      const [edge, room] = [along(wall, -0.25, i / count), along(wall, -BACK, i / count)]
      model.rod([...edge, foot - 0.4], [...edge, top], 0.1, WHITE, 4)
      beam(edge, room)
    }
    beam(along(wall, -0.25, 0), along(wall, -0.25, 1))
  }
  const bend = Array.from({ length: 5 }, (_, i) => from + (sweep * i) / 4).map(
    (angle): readonly [number, number] => [
      middle[0] + Math.cos(angle) * (CORNER - 0.25),
      middle[1] - Math.sin(angle) * (CORNER - 0.25),
    ],
  )
  bend.forEach((to, i) => {
    model.rod([...to, foot - 0.4], [...to, top], 0.1, WHITE, 4)
    beam(to, middle)
    const before = bend[i - 1]
    if (before) beam(before, to)
  })
  // The restaurant behind the garden.
  const room = [
    ...[along(first, -BACK, 0), along(first, -BACK, 1), along(last, -BACK, 0)],
    ...[along(last, -BACK, 1), ...sides.slice(0, 1).map((wall) => along(wall, -BACK, 1))],
  ]
  const ring = tidy(room.flat())
  model.prism([ring], foot - 0.5, top + 0.2, PLAIN, ROOF)
  for (const wall of facadesOf(model, ring)) {
    const count = Math.floor(wall.length / 2.6)
    for (let i = 0; i < count; i++)
      wall.box(((i + 0.5) / count) * wall.length, foot, 0, [1.8, 0.04, 2.1], DARK_GLASS)
  }
}

/** Leaves out corners that lie closer together than a wall can be. */
const tidy = (ring: readonly number[]): number[] =>
  Array.from({ length: ring.length / 2 }, (_, i) => i * 2).flatMap((i) =>
    Math.hypot(at(ring, i + 2) - at(ring, i), at(ring, i + 3) - at(ring, i + 1)) < 1
      ? []
      : [at(ring, i), at(ring, i + 1)],
  )
