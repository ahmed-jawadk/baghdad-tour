import { VEHICLE_TYPES } from '@/config/traffic.ts'
import {
  BLACK,
  BRAKE_LIGHT,
  CHROME,
  GLASS,
  HEADLIGHT,
  PAINTED,
  SECOND,
  type Coat,
  type VehicleWriter,
} from '../vehicle-writer.ts'
import {
  addCorner,
  addLine,
  addMirrors,
  addPanels,
  addRack,
  addWheels,
  addWindscreen,
  CLEAR_LAMP,
  GAP,
  PLASTIC,
  RED_PLATE,
  type Body,
} from './parts.ts'

const ALLOY: Coat = { colour: '#b4b7b9', gloss: 0.7 }
const RACK: Coat = { colour: '#e6e4de', gloss: 0.4 }

/** The long white one with the high roof and one dark band of windows, as in two of the owner's photos. */
export function addHiace(shape: VehicleWriter): void {
  const { width, wheelbase, wheelRadius: radius } = VEHICLE_TYPES.hiace
  const body: Body = {
    half: width / 2 - 0.02,
    taper: (y) => (y < 1.15 ? 1 : 1 - 0.14 * ((y - 1.15) / 1.13)),
    axles: [-wheelbase / 2, wheelbase / 2],
    radius,
    outline: [
      [-2.42, 0.28],
      [-2.49, 0.48],
      [-2.49, 0.74],
      [-2.44, 0.96],
      [-2.3, 1.16],
      [-2.18, 1.25],
      [-1.5, 1.88],
      [-1.22, 2.06],
      [-0.8, 2.19],
      [-0.2, 2.255],
      [0.9, 2.285],
      [2.3, 2.265],
      [2.62, 2.2],
      [2.74, 2.05],
      [2.85, 1.2],
      [2.88, 0.6],
      [2.82, 0.28],
    ],
  }
  shape.hull(body, body.outline, PAINTED)

  addWindscreen(shape, [-2.18, 1.25], [-1.5, 1.88], [0.8, 0.71], GLASS)
  shape.side(
    body,
    [
      [-1.96, 1.25],
      [-1.42, 1.77],
      [-1.04, 1.8],
      [-1.0, 1.25],
    ],
    GLASS,
  )
  // One dark band, with the glass a little in front of it.
  shape.side(
    body,
    [
      [-0.76, 1.2],
      [-0.88, 1.82],
      [2.5, 1.82],
      [2.56, 1.2],
    ],
    shape.fine ? BLACK : GLASS,
  )
  if (shape.fine)
    for (const [from, to, slope] of [
      [-0.72, 0.16, 0.1],
      [0.2, 0.98, 0],
      [1.02, 1.74, 0],
      [1.78, 2.49, 0],
    ] as const)
      shape.side(
        body,
        [
          [from, 1.24],
          [from - slope, 1.78],
          [to - 0.01, 1.78],
          [to, 1.24],
        ],
        GLASS,
        0.012,
      )
  shape.across([2.755, 1.94], [2.84, 1.28], [0.7, 0.78], GLASS, 0.01)

  addWheels(shape, body, ALLOY)

  // The face: tall lamps that run up the corners, a slim grille and a dark opening in the bumper.
  addPanels(
    shape,
    body,
    'front',
    [
      [0, 0.83],
      [0, 0.94],
      [0.5, 0.95],
      [0.46, 0.83],
    ],
    BLACK,
  )
  for (const y of [0.855, 0.91])
    addPanels(
      shape,
      body,
      'front',
      [
        [0, y],
        [0, y + 0.018],
        [0.47, y + 0.018],
        [0.47, y],
      ],
      CHROME,
      0.02,
    )
  addPanels(
    shape,
    body,
    'front',
    [
      [0.5, 0.82],
      [0.56, 0.95],
      [0.8, 1.02],
      [0.8, 0.8],
    ],
    HEADLIGHT,
    0.016,
  )
  const indicator = { inner: 0.81, deep: 0.14, low: 0.8, high: 1.04, finish: CLEAR_LAMP }
  addCorner(shape, body, 'front', indicator)
  shape.box([0, 0.52, -2.49], [1.78, 0.36, 0.1], PAINTED, 4)
  shape.block([0, 0.42, -2.542], [1.0, 0.12, 0.012], PLASTIC)
  shape.block([0, 0.6, -2.544], [0.44, 0.11, 0.012], RED_PLATE)

  // Tall lamps at the back: red, clear and red again.
  const tail = { inner: 0.79, deep: 0.05, finish: BRAKE_LIGHT }
  addCorner(shape, body, 'back', { ...tail, low: 0.93, high: 1.2 })
  addCorner(shape, body, 'back', { ...tail, low: 0.77, high: 0.93, finish: CLEAR_LAMP })
  addCorner(shape, body, 'back', { ...tail, low: 0.68, high: 0.77 })
  shape.box([0, 0.44, 2.93], [1.84, 0.2, 0.2], BLACK, 4)
  shape.block([0, 0.55, 2.93], [1.66, 0.02, 0.18], SECOND)
  shape.block([0, 0.98, 2.872], [0.44, 0.11, 0.014], RED_PLATE)

  addMirrors(shape, body, [1.03, 1.34, -1.9], [0.19, 0.24, 0.11])
  shape.maybe(
    () => addRack(shape, { from: -0.7, to: 2.45, half: 0.7, roof: 2.25, high: 0.11, finish: RACK }),
    0.6,
  )
  if (!shape.fine) return
  for (const z of [-0.94, 0.18]) addLine(shape, body, [z, 0.36], [z, 1.2])
  addLine(shape, body, [-0.94, 1.2], [-0.98, 1.95])
  addLine(shape, body, [0.2, 1.06], [2.5, 1.06], GAP, { which: 1 })
  for (const z of [-1.08, 0.04])
    addLine(shape, body, [z - 0.07, 1.06], [z + 0.07, 1.06], PAINTED, { thick: 0.018, lift: 0.02 })
}
