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

const WHITE_RING: Coat = { colour: '#dedbd2', gloss: 0.1 }
const RACK: Coat = { colour: '#35302f', gloss: 0.3 }

/** The old Kia of the 1990s, dark red in the owner's photo: a flat face, a chrome bumper and a silver sill. */
export function addBesta(shape: VehicleWriter): void {
  const { wheelbase, wheelRadius: radius } = VEHICLE_TYPES.kia
  const body: Body = {
    half: 0.845,
    taper: (y) => (y < 1.05 ? 1 : 1 - 0.13 * ((y - 1.05) / 0.9)),
    axles: [-wheelbase / 2, wheelbase / 2],
    radius,
    outline: [
      [-2.13, 0.28],
      [-2.18, 0.45],
      [-2.17, 0.7],
      [-2.12, 0.92],
      [-2.0, 1.08],
      [-1.94, 1.15],
      [-1.48, 1.77],
      [-1.3, 1.865],
      [-0.9, 1.92],
      [0.5, 1.945],
      [2.05, 1.92],
      [2.3, 1.86],
      [2.39, 1.72],
      [2.46, 1.05],
      [2.46, 0.5],
      [2.4, 0.28],
    ],
  }
  shape.hull(body, body.outline, PAINTED)

  shape.across([-2.0, 1.08], [-1.94, 1.15], [0.74, 0.74], BLACK, 0.008)
  addWindscreen(shape, [-1.94, 1.15], [-1.48, 1.77], [0.75, 0.67], GLASS)
  shape.side(
    body,
    [
      [-1.76, 1.13],
      [-1.35, 1.72],
      [-0.86, 1.74],
      [-0.86, 1.13],
    ],
    GLASS,
  )
  for (const [from, to] of [
    [-0.72, 0.28],
    [0.36, 1.28],
    [1.36, 2.2],
  ] as const)
    shape.side(
      body,
      [
        [from, 1.13],
        [from, 1.74],
        [to - 0.03, 1.74],
        [to, 1.13],
      ],
      GLASS,
    )
  shape.across([2.4, 1.68], [2.45, 1.14], [0.64, 0.7], GLASS, 0.008)

  addSill(shape, body, [0.28, 0.56], SECOND)
  addSill(shape, body, [0.57, 0.63], PLASTIC)
  addWheels(shape, body, STEEL, SECOND)
  // Some have a white ring on their tyres.
  shape.maybe(() => {
    for (const s of [-1, 1])
      for (const z of body.axles)
        shape.ring([s * 0.866, radius, z], radius * 0.8, [0.006, 0.014], WHITE_RING)
  }, 0.5)

  // The face: lamps close to the bumper, and nothing between them.
  addPanels(
    shape,
    body,
    'front',
    [
      [0.36, 0.67],
      [0.4, 0.82],
      [0.66, 0.84],
      [0.66, 0.67],
    ],
    HEADLIGHT,
    0.014,
  )
  const indicator = { inner: 0.67, deep: 0.1, low: 0.67, high: 0.82, finish: CLEAR_LAMP }
  addCorner(shape, body, 'front', indicator)
  shape.box([0, 0.54, -2.2], [1.72, 0.17, 0.16], CHROME)
  shape.box([0, 0.36, -2.16], [1.66, 0.16, 0.12], SECOND)
  for (const s of [-1, 1]) {
    shape.box([s * 0.84, 0.54, -2.0], [0.06, 0.16, 0.42], CHROME)
    shape.block([s * 0.62, 0.55, -2.283], [0.3, 0.07, 0.012], BLACK)
  }
  shape.block([0, 0.55, -2.288], [0.44, 0.11, 0.012], RED_PLATE)

  const tail = { inner: 0.68, deep: 0.02, low: 0.7, high: 0.98, finish: BRAKE_LIGHT }
  addCorner(shape, body, 'back', tail)
  addCorner(shape, body, 'back', { ...tail, low: 0.62, high: 0.69, finish: AMBER })
  shape.box([0, 0.46, 2.49], [1.7, 0.17, 0.12], CHROME)
  shape.block([0, 0.74, 2.47], [0.42, 0.11, 0.014], RED_PLATE)

  addMirrors(shape, body, [0.97, 1.46, -1.72], [0.17, 0.3, 0.06])
  addRack(shape, { from: -0.85, to: 2.1, half: 0.68, roof: 1.93, high: 0.15, finish: RACK })
  if (!shape.fine) return
  for (const z of [-0.79, 0.32]) addLine(shape, body, [z, 0.4], [z, 1.84])
  addLine(shape, body, [0.36, 1.0], [2.15, 1.0], GAP, { which: 1 })
  addLine(shape, body, [-1.76, 1.11], [-0.86, 1.11], CHROME, { lift: 0.008 })
  for (const z of [-0.92, 0.2])
    addLine(shape, body, [z - 0.06, 0.95], [z + 0.06, 0.95], BLACK, { thick: 0.016, lift: 0.014 })
}
