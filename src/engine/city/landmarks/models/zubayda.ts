import { Facade } from '../kit/facade.ts'
import { addGraves, addTombHouse } from '../kit/graves.ts'
import { addNicheCone, type NicheRow } from '../kit/niche-cone.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDrum,
  addFinial,
  addParapet,
  archedOpening,
  DARK_ROOM,
} from '../kit/parts.ts'
import { addLowWall } from '../kit/rampart.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, carved, smooth, woven } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#bf9f74', 0.35)
const EDGE = brick('#cbae84', 0.6)
const WOVEN = woven('#bc9b6e', 0.36)
const CARVED = carved('#c3a478', 0.34)
const LOW_WALL = brick('#b59a74', 0.2)
/** The plaster of the cone before it was covered with white gypsum in 2024. Gypsum turns brown with time. */
const PLASTER = smooth('#c8a97c')
const HOLE = smooth('#4a3a28')
const ROOF = smooth('#bda17a')
const WOOD = smooth('#5a3d27')
const IRON = smooth('#3c4038')

/**
 * The map draws the tomb one and a half times too wide. A side of 5.1 m has better sources, listed in
 * docs/research/places/holy-places.md. This is from its middle to a side.
 */
const BODY = { half: 6.16, high: 8.3 } as const
/** Levels of the sunken panels, read from the photos of 1932 and of today. */
const PANEL = { foot: 2.3, middle: 5, upper: 5.35, top: 7.2, band: 7.5, deep: 0.11 } as const

const FOOT = { radius: 3.42, high: 0.7, gable: 0.75 } as const
/** Its rows from the bottom up, from the drawing of Herzfeld and the photos of 1932. */
const ROWS: readonly NicheRow[] = [
  { high: 1.75, radius: 3.38, around: 16 },
  { high: 1.35, radius: 2.96, around: 16 },
  { high: 1.3, radius: 2.68, around: 16 },
  { high: 1.1, radius: 2.44, around: 16, tips: 16 },
  { high: 1.15, radius: 2.24, around: 16 },
  { high: 1.15, radius: 2.06, around: 16 },
  { high: 1.1, radius: 1.84, around: 16, tips: 8 },
  { high: 1, radius: 1.6, around: 8 },
]

/** The lower building in front of the door, and the low wall around the graves. */
const ENTRANCE = { wide: 8.2, out: 5.6, high: 4.6 } as const
const YARD = { radius: 14.4, sides: 14, high: 1.15, gate: 1.7 } as const

/** قبر الست زبيدة: eight walls of patterned brick, and above them the cone of niches that everybody in Baghdad knows. */
export const buildZubayda: ModelBuilder = (site, { main, near }) => {
  // The entrance is on the north-eastern side.
  const model = standOn(outlineOf(site), [1, 1], main)
  const fine = model.into(near)
  addDrum(model, [0, 0], BODY.half, 8, (side) => addSide(side))
  addDrum(fine, [0, 0], BODY.half, 8, (side) => addOrnaments(side))
  const corners = eightCorners()
  model.plate([corners], BODY.high, ROOF)
  addFoot(model)
  const top = addNicheCone(model, fine, [0, 0, BODY.high + FOOT.high], {
    ...{ rows: ROWS, stuff: PLASTER, round: 0.62, arched: 0.5, holes: HOLE },
  })
  model.turned(
    [0, 0, top - 0.08],
    [
      [0, 1.02],
      [0.18, 1],
      [0.5, 0.66],
      [0.85, 0.3],
      [1.25, 0.05],
    ],
    16,
    PLASTER,
  )
  addFinial(model, [0, 0, top + 1.1], 1.1, IRON)
  addEntrance(model)

  const out = BODY.half + ENTRANCE.out
  const half = ENTRANCE.wide / 2
  const hall = [-half, out, half, out, half, 0, -half, 0]
  const path = [-1, YARD.radius, 1, YARD.radius, 1, out, -1, out]
  const yard = yardRing()
  const house = site.shapes[1]?.[0]
  return [
    roundOf(model, [0, 0], BODY.half + 0.2, -0.5, BODY.high),
    roundOf(model, [0, 0], FOOT.radius, BODY.high, top),
    blockOf(model, [-half, 4, half, out], -0.5, ENTRANCE.high),
    ...addLowWall(model, {
      ...{ line: yard, high: YARD.high, thick: 0.36, stuff: LOW_WALL, edge: EDGE },
    }),
    addGate(model),
    ...addGraves(model, {
      ...{ ring: yard, around: [corners, hall, path] },
      ...{ gap: 1.35, full: 0.8, seed: 1202 },
    }),
    ...(house ? [addTombHouse(model, house)] : []),
  ]
}

const eightCorners = (): number[] =>
  Array.from({ length: 8 }, (_, i) => {
    const angle = ((i - 0.5) / 8) * Math.PI * 2
    const reach = BODY.half / Math.cos(Math.PI / 8)
    return [Math.cos(angle) * reach, -Math.sin(angle) * reach]
  }).flat()

/** The low wall around the graves, from one side of its gate to the other. */
function yardRing(): number[] {
  const { radius, sides, gate } = YARD
  const gap = Math.asin(gate / 2 / radius)
  // The gate is in front of the entrance, a quarter turn clockwise from the right-hand side.
  return Array.from({ length: sides + 1 }, (_, i) => {
    const angle = -Math.PI / 2 + gap + (i / sides) * (Math.PI * 2 - gap * 2)
    return [Math.cos(angle) * radius, -Math.sin(angle) * radius]
  }).flat()
}

/** One of the eight sides: two sunken panels above two others, and a pointed niche in both of the lower ones. */
function addSide(side: Facade): void {
  const { length } = side
  const { foot, middle, upper, top, deep } = PANEL
  const columns = columnsOf(length)
  const panels = columns.flatMap(([left, right]) => [
    rectangle(left, foot, right, middle),
    rectangle(left, upper, right, top),
  ])
  side.wall(
    rectangle(0, -0.4, length, BODY.high),
    panels.map((shape) => ({ shape, deep, side: EDGE, back: null })),
    BRICK,
  )
  for (const [left, right] of columns) {
    side.wall(
      rectangle(left, foot, right, middle),
      [archedOpening(nicheIn(left, right), 0.5, EDGE, BRICK)],
      BRICK,
      -deep,
    )
    side.sheet([rectangle(left, upper, right, top)], WOVEN, -deep)
  }
  addParapet(side, BODY.high - 0.2, 0.28, EDGE, 0.06)
}

const columnsOf = (length: number): readonly (readonly [number, number])[] => {
  const [corner, post] = [0.42, 0.2]
  return [
    [corner, length / 2 - post],
    [length / 2 + post, length - corner],
  ]
}

const nicheIn = (left: number, right: number): Arch => ({
  ...{ middle: (left + right) / 2, width: 1.12, foot: PANEL.foot, spring: 3.5, top: 4.2 },
})

/** Small patterns of cut brick, only for people who stand close. */
function addOrnaments(side: Facade): void {
  const { length } = side
  side.raised([rectangle(0.42, PANEL.band, length - 0.42, PANEL.band + 0.42)], 0, 0.03, WOVEN)
  for (const [left, right] of columnsOf(length)) {
    const niche = nicheIn(left, right)
    const { middle } = niche
    addArchFrame(side, niche, 0.09, -PANEL.deep + 0.04, EDGE)
    side.sheet(
      [arch({ ...niche, width: 0.86, foot: niche.spring - 0.25, top: niche.top - 0.16 })],
      CARVED,
      -PANEL.deep - 0.48,
    )
    // A small field of stars above the niche, cut out like the point of an arch.
    side.raised(
      [
        [
          ...[middle - 0.56, 4.3, middle, 4.52, middle + 0.56, 4.3],
          ...[middle + 0.56, 4.86, middle - 0.56, 4.86],
        ],
      ],
      -PANEL.deep,
      -PANEL.deep + 0.04,
      CARVED,
    )
  }
}

/** Below the niches runs a row of pointed gables. Each one fills the gap between two niches. */
function addFoot(model: Shaper): void {
  const { radius, high, gable } = FOOT
  const up = BODY.high
  const sides = 16
  model.turned(
    [0, 0, up],
    [
      [0, radius + 0.06],
      [high, radius + 0.06],
    ],
    sides,
    PLASTER,
    { facets: true },
  )
  const half = Math.tan(Math.PI / sides) * (radius + 0.06)
  for (let i = 0; i < sides; i++) {
    const cell = model.at(0, 0, ((i + 0.5) / sides) * Math.PI * 2)
    const [left, right, tip] = [
      [-half, radius + 0.04, up + high],
      [half, radius + 0.04, up + high],
      [0, radius - 0.06, up + high + gable],
    ] as const
    const back = [0, radius - 0.7, up + high + 0.1] as const
    cell.face([left, right, tip], PLASTER)
    cell.face([right, back, tip], PLASTER)
    cell.face([back, left, tip], PLASTER)
  }
}

/** A lower building with one wide pointed arch, in front of the door of the tomb. */
function addEntrance(model: Shaper): void {
  const { wide, out, high } = ENTRANCE
  const [half, front] = [wide / 2, BODY.half + out]
  const face = new Facade(model, [-half, front], [half, front])
  const gate: Arch = { middle: half, width: 3.5, foot: -0.3, spring: 2.1, top: 3.85 }
  face.wall(rectangle(0, -0.4, wide, high), [archedOpening(gate, 2, BRICK, EDGE)], BRICK)
  const frame = rectangle(half - 2.15, 2.1, half + 2.15, high - 0.3)
  const cut = arch({ ...gate, width: 3.9, foot: 2.1, spring: 2.12, top: 4.05 })
  face.raised([frame, cut], 0, 0.05, CARVED)
  face.sheet([rectangle(half - 0.6, 0, half + 0.6, 2)], WOOD, -1.95)
  face.sheet([rectangle(half - 0.45, 2.5, half + 0.45, 3)], DARK_ROOM, -1.95)
  for (const side of [1, -1]) {
    const [near, far] = [front, BODY.half - 1.6]
    const wall =
      side > 0
        ? new Facade(model, [half, near], [half, far])
        : new Facade(model, [-half, far], [-half, near])
    const places = [1.5, 4.1].map((along) => (side > 0 ? along : wall.length - along))
    const niches = places.map((middle): Arch => ({
      ...{ middle, width: 1.5, foot: 0.4, spring: 2.3, top: 3.2 },
    }))
    wall.wall(
      rectangle(0, -0.4, wall.length, high),
      niches.map((shape) => archedOpening(shape, 0.5, EDGE, BRICK)),
      BRICK,
    )
    for (const niche of niches) addArchFrame(wall, niche, 0.14, 0.05, CARVED)
    addParapet(wall, high - 0.2, 0.3, EDGE, 0.08)
  }
  addParapet(face, high - 0.2, 0.3, EDGE, 0.08)
  model.plate(
    [[-half, front, half, front, half, BODY.half - 1.6, -half, BODY.half - 1.6]],
    high,
    ROOF,
  )
}

/** A closed iron gate in the low wall. This is a cemetery, and nobody rides inside. */
function addGate(model: Shaper): ReturnType<typeof blockOf> {
  const half = YARD.gate / 2
  const front = Math.sqrt(YARD.radius ** 2 - half ** 2)
  for (const side of [-1, 1])
    model.box([side * (half + 0.1), front, -0.3], [0.5, 0.5, YARD.high + 0.75], EDGE)
  for (const up of [0.2, 1.15]) model.rod([-half, front, up], [half, front, up], 0.03, IRON, 4)
  for (let i = 0; i <= 8; i++) {
    const right = -half + (i / 8) * YARD.gate
    model.rod([right, front, 0.1], [right, front, 1.25], 0.018, IRON, 4)
  }
  return blockOf(model, [-half - 0.3, front - 0.2, half + 0.3, front + 0.2], -0.5, 1.3)
}
