import { Facade } from '../kit/facade.ts'
import { addGardenLamp } from '../kit/garden-lamp.ts'
import { block } from '../kit/hall.ts'
import { rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, archedOpening } from '../kit/parts.ts'
import type { Local, Shaper } from '../kit/shaper.ts'
import { brick, dial, layered, polished, smooth, type Stuff } from '../kit/stuff.ts'
import { LATTICES } from '@/engine/city/build/lattices.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#d6bd84', 0.3)
const EDGE = brick('#c9ae74', 0.62)
const WOOD = smooth('#4a2a22')
const SLATS = smooth('#5d362b')
const DARK = smooth('#2a2422')
const IRON: Stuff = {
  ...smooth('#4b342c'),
  detail: (along, up) => [along, up, LATTICES.indexOf('diamonds'), 1],
}
const ROCK = layered('#4f5654')
const PALE = smooth('#dcd7ca')
const BLACK = smooth('#3c3b3b')
const LANTERN: Stuff = { ...smooth('#ffe3a6'), surface: 'glow' }
/** Glass of the seven windows, from left to right, each with another colour in its arch. */
const GLASS = ['#c8202a', '#e0b21f', '#2f6fb0', '#2f7d55', '#d0661f', '#31499a', '#b81f2c'].map(
  (hex) => polished(hex),
)
const ARCHES = ['#e8c77a', '#d0661f', '#e0b21f', '#d97a25', '#3f8f6a', '#e39a2f', '#d97a25'].map(
  (hex) => polished(hex),
)

/** Measured in the photo of 2017, with the 9.4 m of the walls on the map as the scale. */
const UP = { left: 9.7, right: 9.1, clock: 12 } as const
const BAY = {
  left: -2.7,
  right: 3.7,
  foot: 3.5,
  sill: 4.6,
  head: 7.2,
  top: 8.2,
  out: 1.15,
} as const
const CANOPY = { far: 11.2, foot: 7.55, top: 8.15, half: 1.35, rail: 9.25 } as const
const FLOOR = 8.4

/** نصب الشناشيل: a piece of a Baghdadi house in the middle of ساحة الخلاني. Both long sides look the same. */
export const buildKhilani: ModelBuilder = (site, { main, lattice }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-1, 0], main)
  addFloor(model)
  const left = [-4.7, -1.4, -0.4, 1.4] as const
  const right = [0.5, -1.05, 4.7, 1.05] as const
  addPier(model, left, UP.left, [
    { middle: -2.85, width: 0.95, top: 2.7 },
    { middle: -1.35, width: 0.95, top: 2.7 },
  ])
  addPier(model, right, UP.right, [{ middle: 3.1, width: 1.25, top: 3.1 }])
  for (const turn of [0, Math.PI]) addBay(model.at(0, 0, turn), turn > 0)
  addClock(model)
  addCanopy(model, model.into(lattice))
  addWater(model)
  for (const [x, y] of [
    [-6.5, 5.2],
    [6.5, 5.2],
    [-6.5, -5.2],
    [6.5, -5.2],
  ] as const)
    addGardenLamp(model, [x, y], 3.2)
  return [
    blockOf(model, [left[0], left[1], right[2], left[3]], -0.5, UP.left),
    roundOf(model, [CANOPY.far - 1.6, 0], 0.7, -0.5, CANOPY.foot),
  ]
}

interface Door {
  readonly middle: number
  readonly width: number
  readonly top: number
}

/** A thick wall of yellow brick with open arches at its foot. */
function addPier(
  model: Shaper,
  [l, b, r, f]: readonly [number, number, number, number],
  top: number,
  doors: readonly Door[],
): void {
  const ring = block(l, b, r, f)
  model.plate([ring], top, EDGE)
  const wide = r - l
  const thick = f - b
  const passages = (flip: boolean): Arch[] =>
    doors.map(({ middle, width, top: high }) => ({
      ...{ middle: flip ? r - middle : middle - l, width, foot: -0.3 },
      ...{ spring: high - width / 2, top: high, style: 'round' as const, steps: 8 },
    }))
  for (const [wall, flip] of [
    [new Facade(model, [l, f], [r, f]), false],
    [new Facade(model, [r, b], [l, b]), true],
  ] as const) {
    const shapes = passages(flip)
    // Each side draws its half of the way through.
    wall.wall(
      rectangle(0, -0.3, wide, top),
      shapes.map((shape) => archedOpening(shape, thick / 2, EDGE, null)),
      BRICK,
    )
    for (const shape of shapes) addArchFrame(wall, shape, 0.24, 0.05, EDGE)
  }
  for (const wall of [new Facade(model, [r, f], [r, b]), new Facade(model, [l, b], [l, f])])
    wall.wall(rectangle(0, -0.3, thick, top), [], BRICK)
}

/** The shanasheel: dark wood in slanting slats, and seven arched windows of coloured glass. */
function addBay(side: Shaper, back: boolean): void {
  const { foot, sill, head, top, out } = BAY
  const [l, r] = back ? [-BAY.right, -BAY.left] : [BAY.left, BAY.right]
  const wide = r - l
  const face = 1.4 + out
  for (const [low, high, bulge] of [
    [foot, sill, 0.1],
    [head, top, 0.1],
  ] as const) {
    side.box([(l + r) / 2, face / 2, low], [wide + bulge * 2, face + bulge * 2, high - low], WOOD, {
      floor: true,
    })
    const wall = new Facade(side, [l - bulge, face + bulge], [r + bulge, face + bulge])
    addSlats(wall, low, high)
  }
  side.box([(l + r) / 2, face / 2, top], [wide + 0.7, face + 0.7, 0.1], DARK, { floor: true })
  // Behind the glass it is dark, so its colours stay strong.
  side.box([(l + r) / 2, face / 2, sill], [wide - 0.1, face - 0.16, head - sill], DARK)
  const wall = new Facade(side, [l, face], [r, face])
  const pitch = wide / GLASS.length
  for (let i = 0; i <= GLASS.length; i++)
    wall.box(i * pitch, sill, -0.1, [0.15, 0.16, head - sill], WOOD)
  GLASS.forEach((glass, i) => {
    const shape: Arch = {
      ...{ middle: (i + 0.5) * pitch, width: pitch - 0.15, foot: 6.35 },
      ...{ spring: 6.72, top: head - 0.08, style: 'round' },
    }
    wall.sheet([rectangle(i * pitch, sill, (i + 1) * pitch, 6.35)], glass, -0.05)
    wall.sheet([rectangle(i * pitch, 6.35, (i + 1) * pitch, head)], ARCHES[i] ?? glass, -0.05)
    const opening = archedOpening(shape, 0.06, WOOD, null).shape
    wall.sheet([rectangle(i * pitch, 6.35, (i + 1) * pitch, head), opening], WOOD, 0.03)
    wall.box(shape.middle, 6.3, -0.04, [pitch, 0.08, 0.07], WOOD)
    for (const aside of [-0.17, 0.17])
      wall.box(shape.middle + aside, sill, -0.04, [0.025, 0.04, head - sill], DARK)
  })
  for (const [from, to] of [
    [
      [r, face],
      [r, 1],
    ],
    [
      [l, 1],
      [l, face],
    ],
  ] as const) {
    const end = new Facade(side, [from[0] ?? 0, from[1] ?? 0], [to[0] ?? 0, to[1] ?? 0])
    end.sheet([rectangle(0, sill, end.length, head)], GLASS[3] ?? WOOD, -0.02)
    for (const along of [0.08, end.length / 2, end.length - 0.08])
      end.box(along, sill, -0.06, [0.14, 0.12, head - sill], WOOD)
  }
}

/** Thin slats that lean left and right in turns. */
function addSlats(wall: Facade, foot: number, top: number): void {
  const high = top - foot
  const count = Math.round(wall.length / 0.24)
  const pitch = wall.length / count
  for (let i = 0; i < count; i++) {
    const lean = Math.floor(i / 6) % 2 ? 0.16 : -0.16
    const middle = (i + 0.5) * pitch
    wall.sheet(
      [
        [
          ...[middle - 0.07 - lean, foot + 0.08, middle + 0.07 - lean, foot + 0.08],
          ...[middle + 0.07 + lean, foot + high - 0.08, middle - 0.07 + lean, foot + high - 0.08],
        ],
      ],
      SLATS,
      0.025,
    )
  }
}

/** A cube with four dials on a short post. */
function addClock(model: Shaper): void {
  const size = 1.75
  const foot = UP.clock - size
  const [x, y] = [0.05, 0]
  model.box([x, y, BAY.top], [0.22, 0.22, foot - BAY.top], DARK)
  model.box([x, y, foot], [size, size, size], WOOD, { floor: true })
  for (let i = 0; i < 4; i++) {
    const side = model.at(x, y, (i * Math.PI) / 2)
    const wall = new Facade(side, [-size / 2, size / 2], [size / 2, size / 2])
    wall.disc(size / 2, foot + size / 2, 0.72, 0, 0.05, SLATS)
    wall.disc(size / 2, foot + size / 2, 0.66, 0.05, 0.07, dial(size / 2, foot + size / 2, 0.66))
  }
}

/** A balcony on one black column, with an iron railing, flower pots and three lanterns. */
function addCanopy(model: Shaper, lattice: Shaper): void {
  const { far, foot, top, half, rail } = CANOPY
  const near = 4.2
  const middle = (near + far) / 2
  model.box([middle, 0, foot], [far - near, half * 2, top - foot], BLACK, { floor: true })
  const column: Local = [far - 1.6, 0, 0]
  model.turned(
    [column[0], column[1], -0.2],
    [
      [0, 0.68],
      [0.6, 0.68],
      [0.75, 0.5],
      [5.7, 0.46],
      [5.9, 0.58],
      [6.1, 0.5],
      [6.5, 0.62],
      [6.9, 0.88],
      [6.95, 0.72],
    ],
    12,
    BLACK,
  )
  model.box([column[0], 0, 6.75], [1.75, 1.75, foot - 6.75], BLACK, { floor: true })
  const edges = [
    [near + 0.6, half - 0.08],
    [far - 0.08, half - 0.08],
    [far - 0.08, -half + 0.08],
    [near + 0.6, -half + 0.08],
  ] as const
  edges.slice(1).forEach((to, i) => {
    const from = edges[i] ?? to
    new Facade(lattice, from, to).sheet(
      [rectangle(0, top + 0.08, Math.hypot(to[0] - from[0], to[1] - from[1]), rail)],
      IRON,
      0,
    )
    for (const up of [top + 0.08, rail])
      model.rod([from[0], from[1], up], [to[0], to[1], up], 0.035, DARK, 4)
    model.rod([to[0], to[1], top], [to[0], to[1], rail], 0.04, DARK, 4)
  })
  for (const [x, y] of [
    [6.4, 1],
    [7.2, 1],
    [7.9, -1],
    [6.6, -1],
  ] as const)
    model.turned(
      [x, y, top],
      [
        [0, 0.12],
        [0.3, 0.2],
        [0.34, 0.2],
        [0.35, 0.02],
      ],
      8,
      EDGE,
    )
  for (const x of [5.3, 6.6, 7.9]) {
    model.rod([x, 0.7, foot], [x, 0.7, foot - 0.45], 0.012, DARK, 3)
    model.turned(
      [x, 0.7, foot - 1],
      [
        [0, 0.05],
        [0.12, 0.13],
        [0.4, 0.17],
      ],
      6,
      LANTERN,
      { facets: true },
    )
    model.turned(
      [x, 0.7, foot - 0.6],
      [
        [0, 0.2],
        [0.18, 0.02],
      ],
      6,
      DARK,
      { facets: true },
    )
  }
}

/** Dark blocks in steps between the two walls, where the water runs down. */
function addWater(model: Shaper): void {
  for (const [x, wide, high] of [
    [0.05, 0.9, 1.9],
    [0.9, 1.5, 1.35],
    [1.5, 2.3, 0.8],
  ] as const)
    model.box([x, 1.1, -0.1], [wide, 2.4, high + 0.1], ROCK)
  model.box([0.9, 2.6, -0.1], [4.4, 1.4, 0.45], ROCK, { lid: polished('#6fa3ad') })
}

/** Black and white stones around the monument, as in the picture of 2022. */
function addFloor(model: Shaper): void {
  const size = 1.05
  const count = Math.ceil(FLOOR / size)
  for (let i = -count; i < count; i++)
    for (let k = -count; k < count; k++) {
      const [x, y] = [(i + 0.5) * size, (k + 0.5) * size]
      if (Math.hypot(x * 0.82, y) > FLOOR - 0.5) continue
      const [l, r, b, f] = [x - size / 2, x + size / 2, y - size / 2, y + size / 2]
      model.face(
        [
          [l, f, 0.1],
          [r, f, 0.1],
          [r, b, 0.1],
          [l, b, 0.1],
        ],
        (i + k) % 2 ? BLACK : PALE,
      )
    }
}
