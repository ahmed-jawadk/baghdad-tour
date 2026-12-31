import { turn } from '@/shared/outline.ts'
import { Facade, facadesOf } from '../kit/facade.ts'
import { arch, domeRings, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addFinial,
  addHoneycomb,
  addParapet,
  addRibbed,
  addStages,
  archedOpening,
  DARK_ROOM,
  GOLD,
} from '../kit/parts.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { brick, carved, dial, smooth, stone, tiles } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#cfb283', 0.3)
const EDGE = brick('#dac194', 0.66)
const PATTERN = carved('#cbae7e', 0.7)
const PALE = smooth('#d3c19b')
const ROOF = smooth('#c8bba1')
const BLUE = '#2a8a9a'
const NAVY = tiles('plain', '#24407e', 1)
const FLOWERS = tiles('flowers', BLUE, 0.9)
const BORDER = tiles('border', BLUE, 0.8)
/** Glazed diamonds, dark blue and turquoise, between the bricks of the minaret. */
const GLAZED = tiles('diamonds', '#2f8fb0', 0.8)
const RIBS = brick('#cdb48c', 0.5)
/** Finer than on the walls, as in the photos of the gate. */
const RELIEF = carved('#cfae74', 0.42)
const MARBLE = smooth('#e9e4da')
const LATTICE = carved('#e9e2d2', 0.62)

const UP = { wall: 9.6, balcony: 20.5 } as const
/** Heights above the ground of the two kinds of domes, read from photos of today. */
const WIDE_DOME = { foot: 10.1, top: 13.9 } as const
const RIBBED_DOME = { foot: 11.6, top: 16.9 } as const

/** Where the minaret and the gate stand. Neither has a shape on the map. */
const MINARET = {
  /** Metres to the east and north of the middle of the eastern small dome. From two photos taken out of a plane. */
  fromDome: [3.6, -6.5],
} as const
const GATE = {
  /** The entrance on the map: https://www.openstreetmap.org/node/11198944152 */
  x: -4563.8,
  y: 4917.5,
  /** Along the wall that this entrance is in: https://www.openstreetmap.org/way/1580802803 */
  turn: Math.atan2(29.8, 11.2),
  /** It stands in front of that wall. */
  out: 1.6,
  wide: 7.6,
  high: 10,
  deep: 2.4,
  wing: { wide: 2.9, high: 7.1, gap: 0.7 },
} as const

/** جامع الإمام الأعظم أبي حنيفة in الأعظمية. Seen from outside only. */
export const buildAbuHanifa: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [0.3, -1], main)
  const own = model.localRing(ring)
  model.plate([own], UP.wall - 0.6, ROOF)
  for (const wall of facadesOf(model, own)) addWall(wall)
  // Two wide low domes, and two smaller ones that are ribbed today. Until the 1960s these were high and turquoise.
  const domes = site.rounds.map((r) => ({ ...r, place: model.local(r.x, r.y) }))
  const isWide = (radius: number): boolean => radius > 6
  for (const { place, radius } of domes)
    if (isWide(radius)) addWideDome(model, place, radius)
    else addRibbedDome(model, place, radius)
  const [east] = domes.filter(({ radius }) => !isWide(radius)).sort((a, b) => b.x - a.x)
  if (!east) throw new Error('The small domes of Abu Hanifa are not on the map')
  const minaret = model.local(east.x + MINARET.fromDome[0], east.y + MINARET.fromDome[1])
  addMinaret(model, model.into(near), minaret)
  const { turn: along, out, wide, high, deep, wing } = GATE
  const gate = new Shaper(main, GATE.x, GATE.y, along).at(0, out)
  addGate(gate)
  const half = wide / 2
  return [
    { ring, foot: -0.5, top: UP.wall },
    ...domes.map(({ place, radius }) =>
      roundOf(model, place, radius, UP.wall, (isWide(radius) ? WIDE_DOME : RIBBED_DOME).top),
    ),
    roundOf(model, minaret, 2, UP.wall, 34),
    blockOf(gate, [-half, -deep, half, 0], -0.5, high),
    ...[-1, 1].map((side) => {
      const middle = side * (half + wing.gap + wing.wide / 2)
      return blockOf(
        gate,
        [middle - wing.wide / 2, -deep, middle + wing.wide / 2, -0.3],
        -0.5,
        wing.high,
      )
    }),
  ]
}

/** Brick arches with tiles above them, and a blue band along the top, as in the photo of the garden side. */
function addWall(wall: Facade): void {
  const { length } = wall
  const { wall: top } = UP
  const bays = Math.max(1, Math.round(length / 5.2))
  const wide = length / bays
  const arches = Array.from({ length: length > 3.5 ? bays : 0 }, (_, i): Arch => ({
    ...{ middle: (i + 0.5) * wide, width: wide * 0.62, foot: 0.3, spring: 3.9, top: 6 },
  }))
  wall.wall(
    rectangle(0, -0.4, length, top),
    arches.map((shape) => archedOpening(shape, 0.7, EDGE, DARK_ROOM)),
    BRICK,
  )
  for (const shape of arches) {
    addArchFrame(wall, shape, 0.3, 0.14, PATTERN)
    wall.box(shape.middle - wide / 2, 0, 0, [0.7, 0.24, top - 2.2], PATTERN)
  }
  wall.raised([rectangle(0, top - 2.6, length, top - 1.75)], 0, 0.1, FLOWERS)
  wall.raised([rectangle(0, top - 1.7, length, top - 0.8)], 0, 0.16, NAVY)
  addParapet(wall, top - 0.75, 0.9, EDGE)
}

function addWideDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const { foot, top } = WIDE_DOME
  const roof = UP.wall - 0.6
  model.turned(
    [right, front, roof],
    [
      [0, radius + 0.3],
      [foot - roof, radius + 0.3],
      [foot - roof + 0.001, radius],
    ],
    32,
    EDGE,
  )
  addDome(model, [right, front, foot], {
    ...{ radius: radius + 0.1, high: top - foot, stuff: PALE, sides: 44 },
    ...{ belly: 0.98, shoulder: 0.74, finial: 1.8 },
  })
}

/** Sand-coloured brick in narrow ribs, on a round wall. */
function addRibbedDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const { foot, top } = RIBBED_DOME
  const roof = UP.wall - 0.6
  model.turned(
    [right, front, roof],
    [
      [0, radius],
      [foot - roof - 0.35, radius],
    ],
    32,
    BRICK,
  )
  model.turned(
    [right, front, foot - 0.35],
    [
      [0, radius + 0.2],
      [0.35, radius + 0.2],
      [0.351, radius - 0.2],
    ],
    32,
    EDGE,
  )
  addRibbed(
    model,
    [right, front, foot],
    domeRings(radius + 0.12, top - foot, { belly: 0.99, shoulder: 0.6, steps: 10 }),
    { ribs: 48, deep: 0.035, stuff: RIBS, steps: 3 },
  )
  addFinial(model, [right, front, top - 0.05], 2.4)
}

function addMinaret(model: Shaper, near: Shaper, [right, front]: readonly [number, number]): void {
  const { wall, balcony } = UP
  const at = addStages(
    model,
    [right, front, wall - 1],
    [
      { high: 1.2, foot: 2.05, stuff: EDGE },
      { high: balcony - wall - 3.1, foot: 1.75, head: 1.66, stuff: GLAZED },
      { high: 0.7, foot: 1.72, stuff: FLOWERS },
      { high: 0.6, foot: 1.76, stuff: BORDER },
    ],
    22,
  )
  addHoneycomb(
    near,
    [right, front, at],
    { from: 1.7, to: 2.55, high: 1.8, rows: 4, around: 16 },
    EDGE,
    FLOWERS,
  )
  model.turned(
    [right, front, at],
    [
      [0, 1.6],
      [1.8, 2.44],
    ],
    20,
    BRICK,
  )
  const top = addStages(
    model,
    [right, front, at + 1.8],
    [
      { high: 0.3, foot: 2.6, stuff: tiles('plain', '#24407e', 1) },
      { high: 0.9, foot: 2.56, stuff: BORDER },
      { high: 3.9, foot: 1.27, head: 1.22, stuff: tiles('diamonds', '#2f8fb0', 1.25) },
      { high: 1.5, foot: 1.27, stuff: tiles('garden', '#cbb58a', 0.8) },
    ],
    20,
  )
  addRibbed(
    model,
    [right, front, top],
    [
      [0, 1.24],
      [0.35, 1.42],
      [0.95, 1.46],
      [1.6, 1.2],
      [2.15, 0.74],
      [2.6, 0.2],
      [2.7, 0.05],
    ],
    { ribs: 20, deep: 0.12, stuff: GOLD },
  )
  addFinial(model, [right, front, top + 2.65], 1.5)
}

/** The gate in the east: a high frame of carved brick around a pointed arch, and a lower one on each side of it. */
function addGate(model: Shaper): void {
  const { wide, high, deep, wing } = GATE
  addPortal(model, [0, 0], [wide, deep, high], {
    ...{ middle: wide / 2, width: 3.7, foot: -0.3, spring: 4.1, top: 6.5 },
  })
  for (const side of [-1, 1])
    addPortal(
      model,
      [side * (wide / 2 + wing.gap + wing.wide / 2), -0.3],
      [wing.wide, deep - 0.3, wing.high],
      { middle: wing.wide / 2, width: 1.5, foot: -0.3, spring: 4.2, top: 5.3 },
    )
  const [left, right] = [-(wide / 2 + wing.gap + wing.wide), wide / 2 + wing.gap + wing.wide]
  // White marble below the gate.
  model.box([0, 0.2, -0.2], [right - left + 1, deep * 2 + 0.4, 0.32], MARBLE)
}

function addPortal(
  model: Shaper,
  [middle, front]: readonly [number, number],
  [wide, deep, high]: readonly [number, number, number],
  shape: Arch,
): void {
  const half = wide / 2
  const outline = rectangle(0, -0.3, wide, high)
  const wall = new Facade(model, [middle - half, front], [middle + half, front])
  const back = new Facade(model, [middle + half, front - deep], [middle - half, front - deep])
  // From both sides you look at the same doors of white lattice, which are closed.
  const doors = arch({ ...shape, width: shape.width - 0.04 })
  for (const face of [wall, back]) {
    face.wall(outline, [archedOpening(shape, deep / 2 - 0.05, EDGE, DARK_ROOM)], RELIEF)
    addArchFrame(face, shape, 0.28, 0.12, EDGE)
    face.sheet([doors], DARK_ROOM, -deep / 2 + 0.1)
    face.sheet(
      [rectangle(half - shape.width / 2 + 0.1, 0.1, half + shape.width / 2 - 0.1, 3.4)],
      LATTICE,
      -deep / 2 + 0.14,
    )
    for (const x of [0.32, wide - 0.32])
      face.raised([rectangle(x - 0.32, 0, x + 0.32, high)], 0, 0.22, RELIEF)
    face.raised([rectangle(0.64, high - 0.8, wide - 0.64, high)], 0, 0.22, RELIEF)
  }
  wall.edge(outline, -deep, 0, BRICK)
}

/** Heights of the clock tower. The map gives 34 m, and the photo the share of everything below. */
const CLOCK = { high: 34, middle: 28.4, radius: 1.3, foot: 1.1 } as const

/** ساعة الأعظمية: a round tower that is covered with stars of brick from top to bottom, with four clocks. */
export const buildAdhamiyaClock: ModelBuilder = (site, { main }) => {
  const ring = outlineOf(site)
  const model = new Shaper(main, site.x, site.y, 0)
  const radius = Math.sqrt(turn(ring) / (2 * Math.PI))
  const { high, middle, foot } = CLOCK
  const top = radius - 0.42
  model.turned(
    [0, 0, -0.4],
    [
      [0, radius + 0.55],
      [foot + 0.4, radius + 0.55],
      [foot + 0.401, radius],
    ],
    32,
    stone('#a98a80'),
  )
  model.turned(
    [0, 0, foot],
    [
      [0, radius],
      [high - foot, top],
    ],
    36,
    carved('#d2b684', 1.25),
  )
  // A plain edge at the top, a little wider than the tower.
  model.turned(
    [0, 0, high - 0.35],
    [
      [0, top + 0.1],
      [0.35, top + 0.1],
      [0.351, 0.02],
    ],
    36,
    EDGE,
  )
  for (let i = 0; i < 4; i++) addClock(model.at(0, 0, (i * Math.PI) / 2 + 0.35), radius, middle)
  return [roundOf(model, [0, 0], radius + 0.5, -0.5, high)]
}

/** A flat strip between two mouldings runs up the tower. Near its end it carries a clock in a frame with eight sides. */
function addClock(model: Shaper, radius: number, up: number): void {
  const { high, foot, radius: dialRadius } = CLOCK
  const half = 0.85
  const wide = dialRadius + 0.45
  const lean = 0.42 / (high - foot)
  const reach = (height: number): number => radius - (height - foot) * lean
  for (const [x, thick, stuff, out] of [
    [0, half * 2, BRICK, 0.02],
    [-half, 0.22, EDGE, 0.14],
    [half, 0.22, EDGE, 0.14],
  ] as const) {
    // The strip leans back with the tower, so it is a face and not a box.
    const [low, top] = [reach(foot) + out, reach(high - 0.35) + out]
    const [l, r] = [x - thick / 2, x + thick / 2]
    model.face(
      [
        [l, low, foot],
        [r, low, foot],
        [r, top, high - 0.35],
        [l, top, high - 0.35],
      ],
      stuff,
    )
    for (const [edge, side] of [
      [l, -1],
      [r, 1],
    ] as const) {
      const corners: Local[] = [
        [edge, low, foot],
        [edge, low - 0.5, foot],
        [edge, top - 0.5, high - 0.35],
        [edge, top, high - 0.35],
      ]
      model.face(side > 0 ? corners : corners.reverse(), stuff)
    }
  }
  const front = reach(up) + 0.05
  const wall = new Facade(model, [-wide, front], [wide, front])
  const frame = Array.from({ length: 8 }, (_, i) => {
    const angle = ((i + 0.5) / 8) * Math.PI * 2
    const size = wide / Math.cos(Math.PI / 8)
    return [wide + Math.cos(angle) * size, up + Math.sin(angle) * size]
  }).flat()
  wall.raised([frame], -1.4, 0.16, EDGE)
  wall.disc(wide, up, dialRadius, 0, 0.22, dial(wide, up, dialRadius))
  // A slot in the strip above the clock.
  wall.sheet([rectangle(wide - 0.7, up + 2.9, wide + 0.7, up + 3.4)], DARK_ROOM, 0.03)
}
