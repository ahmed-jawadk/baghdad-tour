import type { Facade } from '../kit/facade.ts'
import { addHall, block, longest, wallsFacing } from '../kit/hall.ts'
import { rectangle } from '../kit/outlines.ts'
import { DARK_GLASS, DARK_ROOM } from '../kit/parts.ts'
import { addRoundWall, type Gap } from '../kit/round-wall.ts'
import type { Shaper } from '../kit/shaper.ts'
import { smooth } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const WHITE = smooth('#ddd8cc')
const EDGE = smooth('#cbc5b7')
const RING = smooth('#b3a294')
const FAR_RINGS = smooth('#80726a')
const SHADE = smooth('#4a403a')
const PANEL = smooth('#a79c8d')
const SHUTTER = smooth('#77797a')
const ROOF = smooth('#bdb6a8')

/** The map has all of these heights and columns. */
const UP = { shops: 5, box: 13, tower: 16, top: 29 } as const
const TOWER = { radius: 7.8, neck: 6, columns: 7.1 } as const
/** Half of the side of the box, and where its columns stand on the ground. */
const HALF = { shops: 6.2, column: [-8.4, -3.2, 3.2, 8.4] } as const
/** Counted in the photos: seven rows, and seventeen or twelve rings in a row. */
const SCREEN = { foot: 6.1, rows: 7, pitch: 0.88, ring: 0.44, hole: 0.34 } as const

/** عمارة عبود: a white round tower on a square box that hides behind rings of concrete. */
export const buildAbboud: ModelBuilder = (site, { main, near, far }) => {
  const ring = outlineOf(site)
  // The long screen looks at شارع الرشيد.
  const model = standOn(ring, [-0.57, -0.82], main)
  const { left, right, front, back } = extentOf(model.localRing(ring))
  const half = Math.min(right - left, front - back) / 2
  addShops(model, half)
  const walls = addHall(model, block(-half, -half, half, half), {
    ...{ foot: UP.shops, high: UP.box, wall: WHITE, edge: WHITE, roof: ROOF },
  })
  model.plate([block(-half, -half, half, half)], UP.shops, EDGE, true)
  const own = [model.into(near), model.into(far)] as const
  const lane = longest(wallsFacing(walls, [1, 0]))
  for (const wall of walls) addScreen(wall, own, wall === lane, half)
  addTower(model)
  return [
    blockOf(model, [-HALF.shops, -HALF.shops, HALF.shops, HALF.shops], -0.5, UP.shops),
    ...corners(model),
    blockOf(model, [-half, -half, half, half], UP.shops, UP.box),
    roundOf(model, [0, 0], TOWER.radius, UP.box, UP.top),
  ]
}

const onEdge = (i: number, k: number): boolean => i % 3 === 0 || k % 3 === 0

/** Only the columns beside the street can stop a motorcycle. */
const corners = (model: Shaper) =>
  HALF.column.flatMap((x, i) =>
    HALF.column.flatMap((y, k) =>
      onEdge(i, k) ? [roundOf(model, [x, y], 0.36, -0.5, UP.shops)] : [],
    ),
  )

/** You walk in the shade of the box, between its columns and the shops. */
function addShops(model: Shaper, half: number): void {
  const room = block(-HALF.shops, -HALF.shops, HALF.shops, HALF.shops)
  for (const wall of addHall(model, room, {
    ...{ high: UP.shops, wall: PANEL, edge: PANEL, roof: ROOF },
  })) {
    const count = 4
    for (let i = 0; i < count; i++) {
      const middle = ((i + 0.5) / count) * wall.length
      wall.box(middle, -0.2, 0, [2.5, 0.05, 3.3], i % 2 ? DARK_ROOM : SHUTTER)
      wall.box(middle, 3.4, 0, [2.7, 0.18, 0.75], EDGE)
    }
  }
  HALF.column.forEach((x, i) =>
    HALF.column.forEach((y, k) => {
      if (onEdge(i, k)) column(model, [x, y], -0.3, UP.shops, 0.36)
    }),
  )
  model.plate([block(-half, -half, half, half)], 0.1, EDGE)
}

function column(
  model: Shaper,
  [right, front]: readonly [number, number],
  foot: number,
  top: number,
  radius: number,
): void {
  const outline = [
    [0, radius],
    [top - foot, radius],
  ] as const
  model.turned([right, front, foot], outline, 12, WHITE)
}

/** Rings of concrete in front of a dark room. On the side of the lane, the first part of the wall is blank. */
function addScreen(
  wall: Facade,
  [near, far]: readonly [Shaper, Shaper],
  lane: boolean,
  half: number,
): void {
  const { foot, rows, pitch, ring, hole } = SCREEN
  const columns = lane ? 12 : 17
  const wide = columns * pitch
  const from = lane ? wall.length - wide - 0.5 : half - wide / 2
  const top = foot + rows * pitch
  wall.raised([rectangle(0, UP.shops, wall.length, foot - 0.25)], 0, 0.3, WHITE)
  wall.raised([rectangle(0, top + 0.2, wall.length, UP.box)], 0, 0.3, WHITE)
  wall.raised([rectangle(from - 0.35, foot - 0.3, from, top + 0.25)], 0, 0.5, WHITE)
  wall.raised([rectangle(from + wide, foot - 0.3, from + wide + 0.35, top + 0.25)], 0, 0.5, WHITE)
  wall.sheet([rectangle(from, foot - 0.25, from + wide, top + 0.2)], SHADE, 0.02)
  wall.on(far).sheet([rectangle(from, foot - 0.25, from + wide, top + 0.2)], FAR_RINGS, 0.2)
  const fine = wall.on(near)
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < columns; i++) {
      const [x, y] = [from + (i + 0.5) * pitch, foot + (row + 0.5) * pitch]
      const outline = [circle(x, y, ring), circle(x, y, hole)]
      fine.sheet(outline, RING, 0.26)
      fine.edge(outline[1] ?? [], 0.02, 0.26, RING, true)
    }
}

const circle = (x: number, y: number, radius: number): number[] =>
  Array.from({ length: 12 }, (_, i) => {
    const angle = ((i + 0.5) / 12) * Math.PI * 2
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]
  }).flat()

const degrees = (angle: number): number => (angle * Math.PI) / 180

/** Four floors with pairs of wide windows. On every floor they stand above the gaps of the floor below. */
function addTower(model: Shaper): void {
  const { radius, neck, columns } = TOWER
  for (let i = 0; i < 8; i++) {
    const angle = degrees(i * 45 + 22)
    const place = [Math.cos(angle) * columns, Math.sin(angle) * columns] as const
    column(model, place, UP.box, UP.tower + 0.1, 0.35)
  }
  const inner = [
    [0, neck],
    [UP.tower - UP.box, neck],
  ] as const
  model.turned([0, 0, UP.box], inner, 32, PANEL)
  for (const up of [UP.box + 0.9, UP.box + 1.9])
    model.turned(
      [0, 0, up],
      [
        [0, neck + 0.05],
        [0.12, neck + 0.05],
      ],
      32,
      EDGE,
    )
  // The underside is a wide ring with a round lip.
  const lip = [
    [-0.05, neck - 0.1],
    [0, radius - 0.9],
    [0.18, radius - 0.35],
    [0.55, radius],
  ] as const
  model.turned([0, 0, UP.tower], lip, 48, WHITE)
  const rows = [0, 1, 2, 3].map((floor) => {
    const sill = UP.tower + 1.35 + floor * 3.1
    return { sill, head: sill + 1.65, gaps: pairsOf(floor) }
  })
  addRoundWall(model, [0, 0], {
    ...{ radius, foot: UP.tower + 0.55, top: UP.top - 0.3, from: START, sweep: Math.PI * 2 },
    ...{ rows, deep: 0.45, stuff: WHITE, glass: DARK_GLASS },
  })
  const crown = [
    [0, radius + 0.1],
    [0.3, radius + 0.1],
    [0.3, radius - 0.3],
    [-0.35, radius - 0.3],
    [-0.36, 0.05],
  ] as const
  model.turned([0, 0, UP.top - 0.3], crown, 48, WHITE)
  model.box([-1.5, 1, UP.top - 0.7], [4, 3.4, 2.4], WHITE, { lid: ROOF })
  addVents(model)
}

/** The first angle of the round wall. No window on any floor crosses it. */
const START = degrees(-77)
/** One pair of windows, and the post between them. */
const WINDOW = degrees(22)
const POST = degrees(2.6)

function pairsOf(floor: number): Gap[] {
  // The lowest pair looks over the corner of the street.
  const shift = floor % 2 ? 0 : -45
  return [0, 1, 2, 3].flatMap((k) => {
    const middle = degrees(shift + k * 90)
    return [
      [middle - POST / 2 - WINDOW, middle - POST / 2],
      [middle + POST / 2, middle + POST / 2 + WINDOW],
    ] as const
  })
}

/** Two small square holes between the pairs. */
function addVents(model: Shaper): void {
  for (let floor = 0; floor < 4; floor++)
    for (let k = 0; k < 4; k++)
      for (const aside of [-10, 10]) {
        const angle = degrees((floor % 2 ? 45 : 0) + k * 90 + aside)
        const up = UP.tower + 2.1 + floor * 3.1
        const outline = [
          [0, TOWER.radius + 0.02],
          [0.5, TOWER.radius + 0.02],
        ] as const
        model.turned([0, 0, up], outline, 1, DARK_ROOM, { from: angle, sweep: degrees(6) })
      }
}
