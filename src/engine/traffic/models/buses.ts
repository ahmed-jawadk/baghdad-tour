import type { Point } from '@/engine/ride/model/shape-writer.ts'
import { VEHICLE_TYPES } from '@/config/traffic.ts'
import type { VehicleSign } from '@/content/vehicle-signs.ts'
import { placeOnSheet } from './print.ts'
import {
  AMBER,
  BLACK,
  BRAKE_LIGHT,
  GLASS,
  HEADLIGHT,
  PLATE,
  STEEL,
  VehicleWriter,
  type Coat,
  type Hull,
  type ModelData,
  type Side,
} from './vehicle-writer.ts'

/** The red of Baghdad's public buses. */
const RED: Coat = { colour: '#b9161b', gloss: 0.55 }
const DARK_RED: Coat = { colour: '#8e1217', gloss: 0.4 }
const WHITE: Coat = { colour: '#e9e6df', gloss: 0.45 }
const FRAME: Coat = { colour: '#0e1113', gloss: 0.6 }
const DISPLAY: Coat = { colour: '#0b0b0b', gloss: 0.3, lamp: 6 }

const box = (z0: number, z1: number, y0: number, y1: number): Side[] => [
  [z0, y0],
  [z0, y1],
  [z1, y1],
  [z1, y0],
]

/** What both kinds of bus have in common: wheels, lights, mirrors, doors and the board that says where it goes. */
function addFittings(
  shape: VehicleWriter,
  hull: Hull,
  {
    front,
    back,
    high,
    board,
    sign,
    wheelbase,
    radius,
  }: {
    front: number
    back: number
    /** Height of the windscreen, and of the middle of the board above it. */
    high: number
    board: number
    sign: VehicleSign
    wheelbase: number
    radius: number
  },
): void {
  for (const z of [-wheelbase / 2, wheelbase / 2]) {
    shape.arch(hull, [z, radius], radius + 0.1)
    for (const s of [-1, 1])
      shape.carWheel(s * (hull.half - 0.15), [z, radius], radius, 0.28, STEEL)
  }
  for (const s of [-1, 1]) {
    shape.block([s * 0.92, 0.72, front - 0.005], [0.42, 0.17, 0.06], HEADLIGHT)
    shape.block([s * 1.14, 0.72, front + 0.03], [0.12, 0.15, 0.08], AMBER)
    shape.tube(
      [
        [s * 1.0, high - 0.02, front + 0.2],
        [s * 1.28, high + 0.02, front - 0.08],
        [s * 1.36, high - 0.2, front - 0.06],
      ],
      0.022,
      BLACK,
      6,
      3,
    )
    shape.box([s * 1.37, high - 0.42, front - 0.06], [0.16, 0.42, 0.09], BLACK)
    for (const [y, coat] of [
      [1.0, BRAKE_LIGHT],
      [1.2, AMBER],
      [0.84, BRAKE_LIGHT],
    ] as const)
      shape.block([s * 1.08, y, back + 0.002], [0.16, 0.14, 0.03], coat)
  }
  shape.box([0, 0.44, front + 0.03], [2.4, 0.26, 0.16], DARK_RED)
  shape.box([0, 0.44, back - 0.03], [2.4, 0.22, 0.14], DARK_RED)
  shape.block([0, 0.45, front - 0.06], [0.46, 0.12, 0.01], PLATE)
  shape.block([0, 0.66, back + 0.008], [0.46, 0.12, 0.01], PLATE)
  // In Iraq people get on at the right side.
  const doors: readonly (readonly [number, number])[] = [
    [front + 0.45, front + 1.5],
    [-0.75, 0.6],
  ]
  for (const [z0, z1] of doors) {
    shape.side(hull, box(z0, z1, 0.42, 2.42), FRAME, 0.012, 1)
    const middle = (z0 + z1) / 2
    for (const [a, b] of [
      [z0 + 0.06, middle - 0.03],
      [middle + 0.03, z1 - 0.06],
    ] as const)
      shape.side(hull, box(a, b, 0.52, 2.34), GLASS, 0.018, 1)
  }
  shape.text([0, board, front - 0.02], [-0.62, 0, 0], [0, 0.13, 0], placeOnSheet(sign), DISPLAY)
  shape.block([0, 0.3, (front + back) / 2], [2.2, 0.16, back - front - 0.6], BLACK)
  if (!shape.fine) return
  for (const x of [-0.75, 0.15]) {
    const wiper: Point[] = [
      [x, 1.06, front - 0.045],
      [x + 0.62, 1.5, front - 0.02],
    ]
    shape.tube(wiper, 0.012, BLACK, 4, 1)
  }
  for (const y of [0.75, 0.87, 0.99, 1.11])
    shape.block([0, y + 0.35, back + 0.004], [1.3, 0.035, 0.02], BLACK)
}

/** The long red bus with one deck. */
export function bus(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness)
  const { length, width, wheelbase, nose, wheelRadius: radius } = VEHICLE_TYPES.bus
  const front = -wheelbase / 2 - nose + 0.06
  const back = front + length - 0.12
  const hull: Hull = {
    half: width / 2,
    taper: (y) => (y < 1.2 ? 1 : 1 - 0.035 * ((y - 1.2) / 1.95)),
  }
  shape.hull(
    hull,
    [
      [front + 0.06, 0.32],
      [front, 0.6],
      [front, 1.05],
      [front + 0.2, 2.75],
      [front + 0.38, 3.02],
      [front + 0.75, 3.12],
      [back - 0.5, 3.12],
      [back - 0.08, 2.95],
      [back, 2.6],
      [back, 0.6],
      [back - 0.08, 0.32],
    ],
    RED,
    0.09,
  )
  const glass = (y: number): Side => [front + 0.2 * ((y - 1.05) / 1.7), y]
  shape.across(glass(1.1), glass(2.42), [1.13, 1.1], GLASS, 0.012)
  shape.across(glass(2.46), glass(2.74), [1.06, 1.02], FRAME, 0.014)
  // One dark band with windows from the front to the back, and white above it.
  shape.side(
    hull,
    [
      [front + 0.12, 1.32],
      [front + 0.27, 2.52],
      [back - 0.1, 2.52],
      [back - 0.1, 1.32],
    ],
    FRAME,
    0.006,
  )
  const windows = 8
  const [from, to] = [front + 0.42, back - 0.32]
  for (let i = 0; i < windows; i++) {
    const wide = (to - from) / windows
    shape.side(
      hull,
      box(from + i * wide + 0.05, from + (i + 1) * wide - 0.05, 1.4, 2.44),
      GLASS,
      0.01,
    )
    if (shape.fine)
      shape.side(
        hull,
        box(from + i * wide + 0.05, from + (i + 1) * wide - 0.05, 2.08, 2.1),
        FRAME,
        0.013,
      )
  }
  shape.side(hull, box(front + 0.5, back - 0.2, 2.62, 2.86), WHITE, 0.006)
  shape.across([front + 0.9, 3.12], [back - 0.55, 3.12], [1.05, 1.05], WHITE, 0.01)
  shape.box([0, 3.19, 0.6], [1.7, 0.18, 2.6], WHITE)
  shape.across([back - 0.02, 2.42], [back, 1.62], [1.0, 1.05], GLASS, 0.012)
  shape.text(
    [-(width / 2) - 0.008, 0.95, 0.75],
    [0, 0, 1.7],
    [0, 0.16, 0],
    placeOnSheet('company'),
    RED,
  )
  shape.text(
    [width / 2 + 0.008, 0.95, 2.05],
    [0, 0, -1.2],
    [0, 0.12, 0],
    placeOnSheet('company'),
    RED,
  )
  addFittings(shape, hull, {
    ...{ front, back, wheelbase, radius },
    high: 2.35,
    board: 2.6,
    sign: 'muadham',
  })
  return shape.model()
}

/** باص أبو طابقين: Baghdad has had red buses with two decks for generations. */
export function doubleDecker(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness)
  const { length, width, wheelbase, nose, wheelRadius: radius } = VEHICLE_TYPES.doubleDecker
  const front = -wheelbase / 2 - nose + 0.06
  const back = front + length - 0.12
  const hull: Hull = { half: width / 2, taper: (y) => (y < 2 ? 1 : 1 - 0.05 * ((y - 2) / 2.2)) }
  shape.hull(
    hull,
    [
      [front + 0.06, 0.32],
      [front, 0.6],
      [front, 1.1],
      [front + 0.1, 2.4],
      [front + 0.3, 3.75],
      [front + 0.48, 4.05],
      [front + 0.8, 4.16],
      [back - 0.4, 4.16],
      [back - 0.1, 4.0],
      [back, 3.6],
      [back, 0.6],
      [back - 0.08, 0.32],
    ],
    RED,
    0.09,
  )
  const glass = (y: number): Side =>
    y < 2.4 ? [front + 0.1 * ((y - 1.1) / 1.3), y] : [front + 0.1 + 0.2 * ((y - 2.4) / 1.35), y]
  shape.across(glass(1.1), glass(2.1), [1.12, 1.12], GLASS, 0.012)
  shape.across(glass(2.16), glass(2.39), [0.95, 0.95], FRAME, 0.012)
  shape.across(glass(2.62), glass(3.66), [1.1, 1.05], GLASS, 0.012)
  // The lower windows end in a slope in front, as if the red ran down over them.
  shape.side(
    hull,
    [
      [front + 0.1, 1.25],
      [front + 0.16, 2.02],
      [back - 1.9, 2.02],
      [back - 1.9, 1.25],
    ],
    FRAME,
    0.006,
  )
  shape.side(
    hull,
    [
      [front + 0.24, 2.8],
      [front + 0.36, 3.62],
      [back - 0.16, 3.62],
      [back - 0.12, 2.8],
    ],
    FRAME,
    0.006,
  )
  const row = (from: number, to: number, count: number, low: number, high: number): void => {
    const wide = (to - from) / count
    for (let i = 0; i < count; i++)
      shape.side(
        hull,
        box(from + i * wide + 0.04, from + (i + 1) * wide - 0.04, low, high),
        GLASS,
        0.01,
      )
  }
  row(front + 0.4, back - 2.0, 6, 1.31, 1.96)
  row(front + 0.5, back - 0.3, 8, 2.86, 3.56)
  // White lines around the name of the company.
  for (const [y0, y1] of [
    [2.07, 2.14],
    [2.66, 2.73],
  ] as const)
    shape.side(
      hull,
      [
        [front + 1.4, y0],
        [front + 1.3, y1],
        [back - 0.3, y1],
        [back - 0.5, y0],
      ],
      WHITE,
      0.007,
    )
  shape.side(
    hull,
    [
      [front + 0.35, 2.73],
      [front + 1.3, 2.73],
      [front + 1.62, 2.4],
      [front + 1.4, 2.07],
      [front + 1.2, 2.07],
      [front + 1.32, 2.4],
    ],
    WHITE,
    0.007,
  )
  shape.text(
    [-(width / 2) + 0.002, 2.4, 0.9],
    [0, 0, 2.05],
    [0, 0.23, 0],
    placeOnSheet('company'),
    RED,
  )
  shape.text(
    [width / 2 - 0.002, 2.4, 0.9],
    [0, 0, -2.05],
    [0, 0.23, 0],
    placeOnSheet('company'),
    RED,
  )
  shape.across([back - 0.03, 3.55], [back, 2.8], [1.0, 1.05], GLASS, 0.012)
  for (const s of [-1, 1] as const)
    shape.side(hull, box(back - 1.6, back - 0.3, 0.75, 1.75), BLACK, 0.007, s)
  shape.box([0, 4.2, 2.6], [1.6, 0.12, 1.9], DARK_RED)
  addFittings(shape, hull, {
    ...{ front, back, wheelbase, radius },
    high: 2.0,
    board: 2.275,
    sign: 'tahrir',
  })
  return shape.model()
}
