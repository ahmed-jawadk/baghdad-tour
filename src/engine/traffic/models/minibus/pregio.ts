import { VEHICLE_TYPES } from '@/config/traffic.ts'
import {
  AMBER,
  BLACK,
  BRAKE_LIGHT,
  CHROME,
  GLASS,
  HEADLIGHT,
  PAINTED,
  SECOND,
  STEEL,
  type Coat,
  type VehicleWriter,
} from '../vehicle-writer.ts'
import {
  addCorner,
  addLine,
  addMirrors,
  addPanels,
  addRack,
  addSill,
  addWheels,
  addWindscreen,
  CLEAR_LAMP,
  GAP,
  PLASTIC,
  RED_PLATE,
  type Body,
} from './parts.ts'

const RACK: Coat = { colour: '#a9a79f', gloss: 0.45 }
const WATER_TANK: Coat = { colour: '#e4e4df', gloss: 0.4 }

/** The rounder Kia that came after the old one, green above and silver below in the owner's photo. */
export function addPregio(shape: VehicleWriter): void {
  const { width, wheelbase, wheelRadius: radius } = VEHICLE_TYPES.kia
  const body: Body = {
    half: width / 2 - 0.02,
    taper: (y) => (y < 0.95 ? 1 : 1 - 0.14 * ((y - 0.95) / 1.02)),
    axles: [-wheelbase / 2, wheelbase / 2],
    radius,
    outline: [
      [-2.14, 0.28],
      [-2.21, 0.5],
      [-2.2, 0.7],
      [-2.14, 0.88],
      [-1.98, 1.02],
      [-1.8, 1.12],
      [-1.14, 1.79],
      [-0.92, 1.895],
      [-0.5, 1.955],
      [0.6, 1.975],
      [2.0, 1.95],
      [2.34, 1.88],
      [2.45, 1.74],
      [2.53, 1.05],
      [2.53, 0.5],
      [2.46, 0.28],
    ],
  }
  shape.hull(body, body.outline, PAINTED)

  addWindscreen(shape, [-1.8, 1.12], [-1.14, 1.79], [0.78, 0.68], GLASS)
  shape.side(
    body,
    [
      [-1.56, 1.13],
      [-1.0, 1.74],
      [-0.72, 1.77],
      [-0.56, 1.13],
    ],
    GLASS,
  )
  shape.side(
    body,
    [
      [-0.42, 1.13],
      [-0.54, 1.78],
      [0.44, 1.79],
      [0.44, 1.13],
    ],
    GLASS,
  )
  for (const [from, to, slope] of [
    [0.52, 1.4, 0],
    [1.48, 2.34, 0.1],
  ] as const)
    shape.side(
      body,
      [
        [from, 1.13],
        [from, 1.79],
        [to - slope, 1.77],
        [to, 1.13],
      ],
      GLASS,
    )
  shape.across([2.465, 1.7], [2.52, 1.14], [0.66, 0.74], GLASS, 0.008)

  addSill(shape, body, [0.28, 0.64], SECOND)
  addWheels(shape, body, STEEL, SECOND)

  // The face: a grille with upright teeth between two wide lamps, and a round bumper in the colour of the sill.
  addPanels(
    shape,
    body,
    'front',
    [
      [0, 0.69],
      [0, 0.83],
      [0.4, 0.82],
      [0.38, 0.69],
    ],
    BLACK,
  )
  if (shape.fine)
    for (let i = 0; i < 9; i++)
      addPanels(
        shape,
        body,
        'front',
        [
          [i * 0.042, 0.7],
          [i * 0.042, 0.82],
          [i * 0.042 + 0.014, 0.82],
          [i * 0.042 + 0.014, 0.7],
        ],
        CHROME,
        0.022,
      )
  addPanels(
    shape,
    body,
    'front',
    [
      [0.41, 0.69],
      [0.43, 0.83],
      [0.74, 0.85],
      [0.74, 0.69],
    ],
    HEADLIGHT,
    0.014,
  )
  const indicator = { inner: 0.75, deep: 0.16, low: 0.69, high: 0.84, finish: CLEAR_LAMP }
  addCorner(shape, body, 'front', indicator)
  shape.box([0, 0.48, -2.2], [1.76, 0.36, 0.2], SECOND)
  for (const s of [-1, 1]) shape.box([s * 0.875, 0.48, -1.98], [0.06, 0.34, 0.46], SECOND, 4)
  shape.block([0, 0.38, -2.302], [1.1, 0.08, 0.012], PLASTIC)
  shape.block([0, 0.53, -2.306], [0.44, 0.11, 0.012], RED_PLATE)

  const tail = { inner: 0.72, deep: 0.04, low: 0.72, high: 1.06, finish: BRAKE_LIGHT }
  addCorner(shape, body, 'back', tail)
  addCorner(shape, body, 'back', { ...tail, low: 0.64, high: 0.71, finish: AMBER })
  shape.box([0, 0.46, 2.54], [1.76, 0.24, 0.12], SECOND)
  shape.block([0, 0.78, 2.54], [0.42, 0.11, 0.014], RED_PLATE)

  addMirrors(shape, body, [1.0, 1.2, -1.5], [0.2, 0.19, 0.11])
  addRack(shape, { from: -0.45, to: 2.05, half: 0.64, roof: 1.96, high: 0.1, finish: RACK })
  // Drinking water for the road.
  shape.maybe(
    () =>
      shape.loft(
        [2.03, 2.06, 2.36, 2.4].map((y, i) => ({
          at: [0.3, y, -0.05] as const,
          wide: i === 3 ? 0.12 : 0.145,
          high: i === 3 ? 0.12 : 0.145,
        })),
        WATER_TANK,
        { sides: 14, steps: 1 },
      ),
    0.25,
  )
  if (!shape.fine) return
  for (const z of [-0.5, 0.48]) addLine(shape, body, [z, 0.4], [z, 1.86])
  addLine(shape, body, [0.5, 1.02], [2.25, 1.02], GAP, { which: 1 })
  for (const z of [-0.64, 0.36])
    addLine(shape, body, [z - 0.06, 1.0], [z + 0.06, 1.0], PLASTIC, { thick: 0.018, lift: 0.014 })
}
