import type { Point } from '@/engine/ride/model/shape-writer.ts'
import { VEHICLE_TYPES } from '@/config/traffic.ts'
import {
  AMBER,
  BLACK,
  BRAKE_LIGHT,
  CHROME,
  GLASS,
  HEADLIGHT,
  PAINTED,
  PLATE,
  SECOND,
  STEEL,
  VehicleWriter,
  type Coat,
  type Hull,
  type ModelData,
  type Side,
} from './vehicle-writer.ts'

const PLASTIC: Coat = { colour: '#3b3c3d', gloss: 0.25 }
const GAP: Coat = { colour: '#50504e', gloss: 0.2 }

/** الكيا: the minibus that most people in Baghdad take. A van with a very short nose and room for eleven. */
export function kia(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness)
  const { width, wheelbase, wheelRadius: radius } = VEHICLE_TYPES.kia
  const [front, back] = [-wheelbase / 2, wheelbase / 2]
  const body: Hull = {
    half: width / 2 - 0.02,
    taper: (y) =>
      y < 0.95 ? 0.985 + 0.015 * Math.min(1, y / 0.6) : 1 - 0.13 * ((y - 0.95) / 1.02),
  }
  const [bonnet, glassLow, glassHigh]: [Side, Side, Side] = [
    [-2.12, 0.92],
    [-1.78, 1.1],
    [-1.2, 1.8],
  ]
  shape.hull(
    body,
    [
      [-2.17, 0.3],
      [-2.21, 0.6],
      bonnet,
      glassLow,
      glassHigh,
      [-1.02, 1.9],
      [-0.6, 1.955],
      [0.6, 1.98],
      [2.0, 1.96],
      [2.36, 1.9],
      [2.46, 1.76],
      [2.53, 1.05],
      [2.53, 0.5],
      [2.46, 0.3],
    ],
    PAINTED,
  )
  // Windscreen, windows and doors.
  const inset = (from: Side, to: Side, t: number): Side => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
  ]
  shape.across(
    inset(glassLow, glassHigh, 0.05),
    inset(glassLow, glassHigh, 0.97),
    [0.8, 0.69],
    GLASS,
    0.008,
  )
  shape.side(
    body,
    [
      [-1.6, 1.1],
      [-1.06, 1.77],
      [-0.68, 1.8],
      [-0.68, 1.1],
    ],
    GLASS,
  )
  for (const [from, to] of [
    [-0.58, 0.42],
    [0.5, 1.38],
    [1.46, 2.32],
  ] as const)
    shape.side(
      body,
      [
        [from, 1.1],
        [from, 1.79],
        [to - 0.02, 1.79],
        [to, 1.1],
      ],
      GLASS,
    )
  shape.across([2.475, 1.72], [2.525, 1.12], [0.66, 0.74], GLASS, 0.008)
  if (shape.fine) {
    for (const z of [-0.63, 0.46])
      shape.side(
        body,
        [
          [z - 0.006, 0.42],
          [z - 0.006, 1.86],
          [z + 0.006, 1.86],
          [z + 0.006, 0.42],
        ],
        GAP,
        0.004,
      )
    shape.side(
      body,
      [
        [-1.62, 0.95],
        [-1.62, 1.08],
        [-1.608, 1.08],
        [-1.608, 0.95],
      ],
      GAP,
      0.004,
    )
    // The rail of the sliding door, on the side of the pavement.
    shape.side(
      body,
      [
        [0.5, 0.985],
        [0.5, 1.005],
        [2.2, 1.005],
        [2.2, 0.985],
      ],
      GAP,
      0.006,
      1,
    )
    for (const z of [-0.74, 0.34])
      shape.side(
        body,
        [
          [z - 0.07, 0.97],
          [z - 0.07, 1.0],
          [z + 0.05, 1.0],
          [z + 0.05, 0.97],
        ],
        PLASTIC,
        0.012,
      )
  }
  // A coloured band along the side.
  shape.side(
    body,
    [
      [-1.98, 0.68],
      [-1.98, 0.8],
      [2.4, 0.8],
      [2.4, 0.68],
    ],
    SECOND,
    0.005,
  )

  // Front: lights in one line with the grille, and a dark bumper.
  shape.across([-2.2, 0.66], [-2.145, 0.86], [0.42, 0.42], BLACK, 0.012)
  for (const y of [0.71, 0.78]) shape.block([0, y, -2.2], [0.8, 0.018, 0.02], CHROME)
  for (const s of [-1, 1]) {
    shape.block([s * 0.6, 0.755, -2.165], [0.3, 0.17, 0.05], CHROME)
    shape.block([s * 0.6, 0.755, -2.18], [0.26, 0.135, 0.05], HEADLIGHT)
    shape.block([s * 0.81, 0.755, -2.13], [0.1, 0.16, 0.08], AMBER)
    // Mirrors.
    shape.tube(
      [
        [s * 0.88, 1.13, -1.52],
        [s * 0.99, 1.2, -1.58],
      ],
      0.014,
      BLACK,
      5,
      1,
    )
    shape.box([s * 1.02, 1.26, -1.58], [0.07, 0.24, 0.13], BLACK)
    // Back.
    shape.block([s * 0.79, 0.84, 2.535], [0.13, 0.32, 0.03], BRAKE_LIGHT)
    shape.block([s * 0.79, 0.63, 2.535], [0.13, 0.08, 0.03], AMBER)
    shape.carWheel(s * 0.78, [front, radius], radius, 0.2, STEEL)
    shape.carWheel(s * 0.78, [back, radius], radius, 0.2, STEEL)
  }
  shape.box([0, 0.44, -2.2], [1.78, 0.2, 0.14], PLASTIC)
  shape.box([0, 0.42, 2.54], [1.76, 0.18, 0.12], PLASTIC)
  shape.block([0, 0.45, -2.275], [0.42, 0.11, 0.01], PLATE)
  shape.block([0, 0.72, 2.545], [0.42, 0.11, 0.014], PLATE)
  for (const z of [front, back]) shape.arch(body, [z, radius], radius + 0.07)
  shape.block([0, 0.27, 0.15], [1.6, 0.08, 4.4], BLACK)
  if (shape.fine) {
    const wiper = (x: number): Point[] => [
      [x, 1.13, -1.775],
      [x + 0.42, 1.34, -1.6],
    ]
    for (const x of [-0.5, 0.02]) shape.tube(wiper(x), 0.007, BLACK, 4, 1)
    // A roof rack for everything that doesn't fit inside.
    for (const z of [-0.3, 0.4, 1.1, 1.8]) shape.block([0, 2.02, z], [1.3, 0.025, 0.03], PLASTIC)
    for (const s of [-1, 1])
      shape.tube(
        [
          [s * 0.65, 2.05, -0.4],
          [s * 0.65, 2.06, 1.9],
        ],
        0.014,
        PLASTIC,
        5,
        1,
      )
  }
  return shape.model()
}
