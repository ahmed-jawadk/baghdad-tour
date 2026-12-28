import type { Point } from '@/engine/ride/model/shape-writer.ts'
import { VEHICLE_TYPES } from '@/config/traffic.ts'
import { addPerson, seated } from './person.ts'
import {
  AMBER,
  BLACK,
  BRAKE_LIGHT,
  CHROME,
  DYE,
  HEADLIGHT,
  PAINTED,
  PLATE,
  RUBBER,
  STEEL,
  VehicleWriter,
  type Coat,
  type Hull,
  type ModelData,
} from './vehicle-writer.ts'

/** Grey-brown cloth, as on nearly all tuk-tuks in Baghdad. */
const CANVAS: Coat = { colour: '#6d6159', gloss: 0.04 }
const SEAT: Coat = { colour: '#3a2f2a', gloss: 0.2 }
const BLOUSE: Coat = { colour: '#ffffff', gloss: 0, dye: DYE.second }

/** Three wheels, open sides, a driver in front and room for two behind. */
export function tuktuk(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness)
  const { wheelbase, wheelRadius: radius } = VEHICLE_TYPES.tuktuk
  const [front, back] = [-wheelbase / 2, wheelbase / 2]
  const rear: Hull = { half: 0.6, taper: (y) => (y < 0.5 ? 0.97 : 1) }
  const nose: Hull = {
    half: 0.44,
    taper: (y) => 0.72 + 0.28 * Math.min(1, Math.max(0, (y - 0.35) / 0.35)),
  }

  shape.carWheel(0, [front, radius], radius, 0.1, STEEL)
  if (shape.fine)
    for (const s of [-1, 1]) shape.carWheel(s * 0.001, [front, radius], radius, 0.101, STEEL)
  for (const s of [-1, 1]) shape.carWheel(s * 0.52, [back, radius], radius, 0.11, STEEL)

  // The box below the passengers.
  shape.hull(
    rear,
    [
      [0.5, 0.34],
      [0.5, 0.86],
      [0.58, 0.93],
      [1.16, 0.95],
      [1.25, 0.88],
      [1.27, 0.42],
      [1.2, 0.34],
    ],
    PAINTED,
    0.04,
  )
  // Round covers above the rear wheels.
  for (const s of [-1, 1]) {
    shape.ring([s * 0.565, radius + 0.02, back], radius + 0.1, [0.09, 0.022], PAINTED, {
      from: 8,
      to: 172,
      square: 3,
    })
    shape.arch({ half: 0.601, taper: () => 1 }, [back, radius + 0.02], radius + 0.09)
    // The step and the low side of the driver's place.
    shape.block([s * 0.56, 0.33, -0.2], [0.07, 0.11, 1.42], PAINTED)
    shape.loft(
      [
        { at: [s * 0.55, 0.36, -0.86], wide: 0.03, high: 0.07 },
        { at: [s * 0.5, 0.55, -0.93], wide: 0.03, high: 0.09 },
        { at: [s * 0.45, 0.86, -0.98], wide: 0.03, high: 0.1 },
        { at: [s * 0.455, 1.04, -0.98], wide: 0.024, high: 0.07 },
      ],
      PAINTED,
      { sides: 10, steps: 3, square: 3 },
    )
  }
  shape.block([0, 0.31, -0.15], [1.12, 0.05, 1.5], BLACK)

  // The front: a shield with two lights and a dark mask, above the single wheel.
  shape.hull(
    nose,
    [
      [-1.08, 0.42],
      [-1.2, 0.56],
      [-1.21, 0.78],
      [-1.14, 0.98],
      [-1.02, 1.07],
      [-0.95, 1.05],
      [-0.95, 0.42],
    ],
    PAINTED,
    0.05,
  )
  shape.across([-1.2, 0.58], [-1.208, 0.72], [0.17, 0.2], BLACK, 0.012)
  shape.ring([0, radius, front], radius + 0.055, [0.085, 0.016], PAINTED, {
    from: 5,
    to: 150,
    square: 3,
  })
  shape.tube(
    [
      [0, 0.5, front + 0.12],
      [0, radius, front],
    ],
    0.03,
    BLACK,
    8,
    1,
  )
  for (const s of [-1, 1]) {
    shape.ball([s * 0.29, 0.7, -1.2], [0.092, 0.092, 0.05], CHROME)
    shape.ball([s * 0.29, 0.7, -1.225], [0.074, 0.074, 0.042], HEADLIGHT)
    shape.ball([s * 0.38, 0.86, -1.15], [0.04, 0.028, 0.03], AMBER)
    // Mirrors.
    shape.tube(
      [
        [s * 0.44, 1.12, -1],
        [s * 0.6, 1.2, -1.04],
      ],
      0.008,
      BLACK,
      5,
      1,
    )
    shape.ball([s * 0.62, 1.2, -1.04], [0.03, 0.06, 0.02], BLACK)
    // Posts that carry the roof.
    shape.tube(
      [
        [s * 0.44, 1.02, -1.0],
        [s * 0.5, 1.36, -0.88],
        [s * 0.53, 1.62, -0.74],
      ],
      0.018,
      PAINTED,
      8,
      3,
    )
    shape.tube(
      [
        [s * 0.58, 0.9, 0.52],
        [s * 0.58, 1.62, 0.46],
      ],
      0.014,
      BLACK,
      6,
      1,
    )
  }
  shape.tube(
    [
      [-0.5, 1.58, -0.78],
      [0.5, 1.58, -0.78],
    ],
    0.02,
    BLACK,
    6,
    1,
  )
  if (shape.fine) {
    shape.tube(
      [
        [0, 1.06, -1.02],
        [0.12, 1.4, -0.88],
      ],
      0.006,
      BLACK,
      4,
      1,
    )
    shape.block([0, 0.5, -1.17], [0.24, 0.07, 0.01], PLATE)
  }

  // Cloth roof: from above the windscreen to the back and down behind the passengers.
  const cloth = (points: readonly (readonly [z: number, y: number])[]): void =>
    shape.loft(
      points.map(([z, y]) => ({ at: [0, y, z] as Point, wide: 0.022, high: 0.615 })),
      CANVAS,
      { sides: 14, steps: 3, square: 6, up: [1, 0, 0] },
    )
  cloth([
    [-0.86, 1.6],
    [-0.7, 1.665],
    [-0.3, 1.71],
    [0.3, 1.725],
    [0.8, 1.7],
    [1.08, 1.62],
    [1.19, 1.45],
    [1.25, 1.15],
    [1.255, 0.93],
  ])
  const curtain: Hull = { half: 0.585, taper: (y) => (y > 1.55 ? 0.98 : 1) }
  /** The same curve as the roof, a little higher, so that no light comes through between them. */
  const edge = [
    [0.52, 1.72],
    [0.8, 1.705],
    [0.96, 1.67],
    [1.08, 1.625],
    [1.15, 1.54],
    [1.195, 1.45],
    [1.245, 1.15],
    [1.25, 0.92],
  ] as const
  shape.side(curtain, [[0.62, 0.92], [0.56, 1.3], ...edge], CANVAS)
  // The same cloth seen from inside.
  for (const s of [-1, 1])
    shape.face(
      [[0.62, 0.92] as const, ...edge].map(([z, y]): Point => [s * 0.58, y, z]),
      CANVAS,
      [-s, 0, 0],
    )
  shape.across([1.215, 1.42], [1.255, 1.18], [0.24, 0.24], RUBBER, -0.03)

  // Back: air slots, lights and an empty plate.
  for (const y of [0.5, 0.57, 0.64])
    for (const s of [-1, 1]) shape.block([s * 0.28, y, 1.27], [0.32, 0.028, 0.02], BLACK)
  for (const s of [-1, 1]) {
    shape.block([s * 0.5, 0.76, 1.262], [0.09, 0.14, 0.04], BRAKE_LIGHT)
    shape.block([s * 0.5, 0.66, 1.264], [0.09, 0.05, 0.036], AMBER)
  }
  shape.block([0, 0.76, 1.262], [0.24, 0.13, 0.014], PLATE)
  shape.block([0, 0.36, 1.27], [1.12, 0.06, 0.07], BLACK)

  // Seats.
  shape.box([0, 0.66, -0.2], [0.5, 0.12, 0.34], SEAT)
  shape.block([0, 0.48, -0.2], [0.4, 0.28, 0.28], BLACK)
  shape.box([0, 0.63, 0.78], [1.06, 0.14, 0.46], SEAT)
  shape.box([0, 0.96, 1.06], [1.06, 0.5, 0.1], SEAT)
  shape.tube(
    [
      [-0.55, 1.02, 0.06],
      [0.55, 1.02, 0.06],
    ],
    0.014,
    STEEL,
    6,
    1,
  )
  // Handlebar.
  shape.tube(
    [
      [0, 0.92, -0.9],
      [0, 1.03, -0.8],
    ],
    0.03,
    BLACK,
    8,
    1,
  )
  shape.tube(
    [
      [-0.32, 1.02, -0.68],
      [-0.14, 1.05, -0.78],
      [0.14, 1.05, -0.78],
      [0.32, 1.02, -0.68],
    ],
    0.015,
    BLACK,
    6,
    3,
  )

  addPerson(shape, seated([0, 0.7, -0.17], [0.3, 0.34, -0.5]), 'hair')
  shape.maybe(() =>
    addPerson(shape, seated([-0.25, 0.68, 0.84]), 'hair', {
      shirt: BLOUSE,
      trousers: { colour: '#26262b', gloss: 0 },
    }),
  )
  return shape.model()
}
