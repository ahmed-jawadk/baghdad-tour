import { INDUSTRIES_LETTERS } from '@/content/shop-signs.ts'
import type { BoxWriter } from '@/engine/city/build/box-writer.ts'
import { facadesOf, type Facade } from '../kit/facade.ts'
import { addHall, wallsFacing } from '../kit/hall.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import { addParapet, DARK_ROOM } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, layered, smooth } from '../kit/stuff.ts'
import { outlineOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#ab8a6a', 0.2)
const CONCRETE = layered('#a58a71')
const DARKER = layered('#8c735d')
const CREAM = smooth('#d9d1b2')
const INSIDE = smooth('#5b4a3c')
const ROOF = smooth('#b3a48c')
const SAND = smooth('#b9a07f')
const SHOP = smooth('#6d5a49')

/** Read from the two photos of 2018, with the front of 16.3 m on the map as the scale. */
const UP = { shops: 4.2, wall: 29.2, top: 31.5, block: 39.5, crown: 35.2 } as const
/** Layers of the front, in metres before the wall of cream plaster. */
const OUT = { sheet: 0.9, box: 1.7, fin: 1.5 } as const

/** A concrete box on the front: [from, to] along the wall, [foot, top], and its windows from left to right. */
interface Box {
  readonly along: readonly [number, number]
  readonly up: readonly [number, number]
  /** Height of the lower and the upper end of every row of windows. */
  readonly rows: readonly (readonly [number, number])[]
  /** How many arches stand side by side. */
  readonly arches: number
  /** The same arches again below the box, cut upwards, as on the wooden balconies of old houses. */
  readonly below?: boolean
}

/** The right part: a sheet of brick 12.3 m wide, with a strip of cream plaster beside it. */
const SHEET = 12.3
const RIGHT: readonly Box[] = [
  {
    along: [7.7, 9],
    up: [20.4, 29.5],
    rows: [
      [21.7, 25],
      [25.9, 28.9],
    ],
    arches: 1,
    below: true,
  },
  { along: [4.1, 5.1], up: [16.3, 21.6], rows: [[17.8, 21]], arches: 1, below: true },
  {
    along: [8.9, 10.7],
    up: [8.3, 17.7],
    rows: [
      [9.5, 12.9],
      [13.7, 17],
    ],
    arches: 2,
    below: true,
  },
  { along: [6.1, 7.6], up: [8.3, 12.5], rows: [[9.4, 11.7]], arches: 2, below: true },
  { along: [7.8, 8.7], up: [9.2, 11.1], rows: [[9.4, 10.8]], arches: 2 },
  { along: [12.4, 13.9], up: [25.1, 28.7], rows: [[26, 28.1]], arches: 2 },
  { along: [12.4, 13.9], up: [20.2, 24.7], rows: [[21.8, 24.3]], arches: 2, below: true },
  { along: [12.7, 14.1], up: [8.3, 12.3], rows: [[9.3, 12]], arches: 1, below: true },
  { along: [13.3, 15.1], up: [3.8, 7.5], rows: [[5.9, 7]], arches: 3, below: true },
]
const SQUARES = [
  { along: [4.1, 6.5], up: [22.2, 24.4] },
  { along: [5.2, 6.5], up: [18.5, 20.5] },
  { along: [4.2, 4.9], up: [13.6, 16.1] },
  { along: [14.9, 15.5], up: [17, 20.4] },
  { along: [14.2, 15.6], up: [13.2, 16.2] },
] as const
/** Where a part of the sheet is cut away, so that the plaster and a tall box stand in it. */
const CUT = { along: [0.7, 4.4], up: [5.1, 12.3] } as const

/** The left part, 9.1 m wide, where the boxes stand close together. */
const LEFT: readonly Box[] = [
  { along: [0.1, 2.3], up: [24.4, 30.2], rows: [[24.9, 28.4]], arches: 1 },
  {
    along: [0, 1.6],
    up: [15.6, 24],
    rows: [
      [16.3, 19.6],
      [20.3, 23.5],
    ],
    arches: 1,
    below: true,
  },
  {
    along: [1.8, 3.7],
    up: [12.6, 24.8],
    rows: [
      [13, 16],
      [17, 20],
      [21.6, 24.2],
    ],
    arches: 2,
    below: true,
  },
  {
    along: [4.3, 7.1],
    up: [15.9, 25.3],
    rows: [
      [17.4, 20.9],
      [21.5, 24.8],
    ],
    arches: 1,
    below: true,
  },
  {
    along: [7.9, 9.1],
    up: [16.2, 29.3],
    rows: [
      [17.7, 20.4],
      [21.6, 24.4],
      [25.5, 28.7],
    ],
    arches: 1,
    below: true,
  },
  { along: [0.6, 2], up: [3.5, 8.7], rows: [[4.6, 8.2]], arches: 1, below: true },
  { along: [5.9, 8.4], up: [3.4, 9.4], rows: [[4.9, 8.9]], arches: 1, below: true },
  { along: [5.2, 8.5], up: [9.4, 12.2], rows: [[9.6, 11.8]], arches: 3 },
]
const FINS = [
  { along: [2.5, 3.1], top: 31.2 },
  { along: [3.8, 5.6], top: 30.6 },
  { along: [5.3, 6.1], top: 31.5 },
] as const

/** اتحاد الصناعات by رفعة الجادرجي: plaster, concrete and brick in three layers, above a dark ground floor. */
export const buildIndustries: ModelBuilder = (site, { main, signs }) => {
  const [ring, tall] = [outlineOf(site), outlineOf(site, 1)]
  const model = standOn(ring, [-0.62, -0.78], main)
  const own = model.localRing(ring)
  model.plate([own], UP.wall, ROOF)
  // The shops lie in the shade below the front.
  model.plate([own], UP.shops, INSIDE, true)
  const walls = facadesOf(model, own)
  // The front is the wall that stands out furthest. The one beside it is longer, but it lies back.
  const front = wallsFacing(walls).reduce((a, b) =>
    a.place(0, 0, 0)[1] > b.place(0, 0, 0)[1] ? a : b,
  )
  const [left] = wallsFacing(walls, [-1, 0]).filter((wall) => wall.length > 7)
  for (const wall of walls) {
    const [, y] = wall.place(wall.length / 2, 0, 0)
    const seen = wall === front || wall === left
    const street = seen || wall.place(wall.length / 2, 0, 0)[0] < -1
    const foot = street ? UP.shops : -0.4
    wall.wall(rectangle(0, foot, wall.length, UP.wall), [], street ? CREAM : SAND)
    addParapet(wall, UP.wall - 0.1, 0.7, street ? CREAM : SAND, 0.05)
    if (street) addGroundFloor(wall)
    if (street && !seen) addCurve(wall)
    if (!street && y > 0) addBeams(wall)
  }
  addRight(front, signs)
  if (left) addLeft(left)
  addBlock(model, model.localRing(tall))
  return [
    { ring, foot: -0.5, top: UP.wall },
    { ring: tall, foot: -0.5, top: UP.block },
  ]
}

/** Dark doors between narrow pillars, set back below the front. */
function addGroundFloor(wall: Facade): void {
  const { length } = wall
  wall.sheet([rectangle(0, -0.4, length, UP.shops)], SHOP, -0.9)
  const count = Math.max(1, Math.round(length / 3.2))
  for (let i = 0; i < count; i++) {
    const middle = ((i + 0.5) / count) * length
    wall.box(middle, -0.2, -0.88, [(length / count) * 0.72, 0.04, 3], DARK_ROOM)
  }
  for (let i = 0; i <= count; i++)
    wall.box((i / count) * length, -0.4, -0.9, [0.45, 0.6, UP.shops + 0.4], DARKER)
}

/** Frames of concrete filled with brick, on the side where the next house once should have stood. */
function addBeams(wall: Facade): void {
  const { length } = wall
  const bays = Math.max(1, Math.round(length / 4.2))
  wall.raised([rectangle(0, UP.shops, length, UP.wall - 0.5)], 0, 0.04, BRICK)
  for (let i = 0; i <= bays; i++)
    wall.box((i / bays) * length, 0, 0, [0.55, 0.1, UP.wall], CONCRETE)
  for (let up = UP.shops; up < UP.wall; up += 3.55)
    wall.box(length / 2, up - 0.3, 0, [length, 0.1, 0.6], CONCRETE)
}

/** The bend towards شارع الخلاني: upright plates, and a dark column of windows between them. */
function addCurve(wall: Facade): void {
  const { length } = wall
  const middle = length * 0.55
  for (let floor = 0; floor < 7; floor++) {
    const foot = UP.shops + 0.9 + floor * 3.55
    wall.box(middle, foot, 0, [1.25, 0.05, 2.5], DARK_ROOM)
    wall.box(middle, foot - 0.9, 0, [1.35, 0.42, 0.85], CONCRETE)
    wall.box(middle + 0.9, foot - 0.4, 0, [0.3, 0.36, 3], CONCRETE)
  }
  wall.box(
    length * 0.16,
    UP.shops - 0.3,
    0,
    [Math.min(1.1, length * 0.24), OUT.fin, UP.wall - 2.6],
    CONCRETE,
  )
}

/** Draws a box with its arches. `base` is how far the layer behind it stands out. */
function addBox(wall: Facade, { along: [a, b], up: [foot, top], rows, arches, below }: Box): void {
  const wide = b - a
  const pitch = (wide - 0.24) / arches
  const openings = rows.flatMap(([low, high]) =>
    Array.from({ length: arches }, (_, i): Arch => {
      const width = pitch - 0.16
      return {
        ...{ middle: a + 0.12 + (i + 0.5) * pitch, width, foot: low },
        ...{ spring: high - width / 2, top: high, style: 'round', steps: 5 },
      }
    }),
  )
  // The lower edge shows the same arches again.
  const radius = pitch / 2 - 0.08
  const edge = below
    ? Array.from({ length: arches }, (_, i) => a + 0.12 + (i + 0.5) * pitch).flatMap((middle) =>
        Array.from({ length: 9 }, (__, k) => {
          const angle = Math.PI * (1 - k / 8)
          return [middle + Math.cos(angle) * radius, foot + Math.sin(angle) * radius]
        }).flat(),
      )
    : []
  const outline = [a, foot, ...edge, b, foot, b, top, a, top]
  wall.sheet([outline, ...openings.map((shape) => arch(shape))], CONCRETE, OUT.box)
  wall.edge(outline, 0, OUT.box, CONCRETE)
  for (const shape of openings) {
    wall.edge(arch(shape), OUT.box - 0.75, OUT.box, DARKER, true)
    wall.sheet([arch(shape)], DARK_ROOM, OUT.box - 0.75)
    // The lowest part of a window is a low wall of concrete.
    wall.box(shape.middle, shape.foot, OUT.box - 0.7, [shape.width, 0.12, 0.55], CONCRETE)
  }
}

function addRight(wall: Facade, signs: BoxWriter): void {
  const [cutLeft, cutRight] = CUT.along
  const hole = rectangle(cutLeft, CUT.up[0], cutRight, CUT.up[1])
  // The upper edge of the brick goes up and down in steps.
  const sheet = [
    ...[0, UP.shops - 0.2, SHEET, UP.shops - 0.2, SHEET, 29.4, 10.7, 29.4, 10.7, 30.1, 6.6, 30.1],
    ...[6.6, UP.top, 2.9, UP.top, 2.9, 20.6, 0, 20.6],
  ]
  wall.raised([sheet, hole], 0, OUT.sheet, BRICK)
  for (const { along, up } of SQUARES) {
    const out = along[0] < SHEET ? OUT.sheet : 0
    const [middle, wide] = [(along[0] + along[1]) / 2, along[1] - along[0]]
    wall.box(middle, up[0], out, [wide, 0.03, up[1] - up[0]], DARK_ROOM)
    wall.box(middle, up[0] - 0.55, out, [wide + 0.1, 0.16, 0.55], CONCRETE)
  }
  // Inside the cut: a tall box below and a window above.
  wall.box(1.1, CUT.up[0], 0, [0.5, 0.7, CUT.up[1] - CUT.up[0]], DARKER)
  addBox(wall, { along: [1.4, 2.9], up: [5.2, 9.3], rows: [[5.6, 8.9]], arches: 1, below: false })
  wall.box(3.95, 9.3, 0, [0.8, 0.1, 2.9], DARK_ROOM)
  for (const box of RIGHT) addBox(wall, box)
  // A tall plate of concrete ends the front.
  wall.box(16, UP.shops - 0.3, 0, [0.6, 2, UP.top + 1.3 - UP.shops], CONCRETE)
  wall.box(1.6, 20.6, 0, [0.7, OUT.fin, UP.top + 0.9 - 20.6], CONCRETE)
  wall.sign(signs, {
    ...{ along: 8.6, up: 5.6, out: OUT.sheet + 0.02, wide: 6.6 },
    ...{ picture: INDUSTRIES_LETTERS, board: '#a98a6c', writing: '#2f6a44' },
  })
}

function addLeft(wall: Facade): void {
  const stretch = wall.length / 9.1
  const scaled = ([a, b]: readonly [number, number]): [number, number] => [a * stretch, b * stretch]
  for (const { along, top } of FINS) {
    const [a, b] = scaled(along)
    wall.box((a + b) / 2, UP.shops - 0.2, 0, [b - a, 0.7, top - UP.shops], CONCRETE)
  }
  for (const box of LEFT) addBox(wall, { ...box, along: scaled(box.along) })
}

/** The plain high block behind: slim slits, and a last floor that stands out, with a row of small pointed windows. */
function addBlock(model: Shaper, ring: readonly number[]): void {
  const walls = addHall(model, ring, { high: UP.block, wall: SAND, edge: SAND, roof: ROOF })
  for (const wall of walls) {
    const { length } = wall
    wall.raised([rectangle(-0.45, UP.crown, length + 0.45, UP.block + 0.1)], 0, 0.7, SAND)
    const windows = Math.max(3, Math.round(length / 2))
    for (let i = 0; i < windows; i++) {
      const middle = ((i + 0.5) / windows) * length
      const shape: Arch = { middle, width: 0.9, foot: 36.2, spring: 37.7, top: 38.3 }
      wall.sheet([arch(shape)], DARK_ROOM, 0.73)
    }
    const slits = Math.max(2, Math.round(length / 3.4))
    for (let i = 0; i < slits; i++) {
      const middle = ((i + 0.5) / slits) * length
      wall.box(middle, 5, 0, [0.5, 0.03, 29], DARK_ROOM)
      wall.box(middle - 0.5, 4.6, 0, [0.35, 0.5, 30], SAND)
      for (let floor = 0; floor < 8; floor++)
        wall.box(middle + 0.1, 5.4 + floor * 3.55, 0, [0.8, 0.55, 1], SAND)
    }
  }
}
