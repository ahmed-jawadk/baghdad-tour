/** People on and in vehicles. Phase 6b gives the city its walkers, and they can use the same body. */
import type { Point, Slice } from '@/engine/ride/model/shape-writer.ts'
import { DYE, type Coat, type VehicleWriter } from './vehicle-writer.ts'

const SKIN: Coat = { colour: '#b98a66', gloss: 0.08 }
const LIPS: Coat = { colour: '#94604c', gloss: 0.1 }
const HAIR: Coat = { colour: '#1d1713', gloss: 0.18 }
const SHOES: Coat = { colour: '#2c2521', gloss: 0.2 }
const CAP: Coat = { colour: '#d9d2c4', gloss: 0.05 }
const HELMET: Coat = { colour: '#e9e4d8', gloss: 0.6 }
const VISOR: Coat = { colour: '#121518', gloss: 0.92 }

export const SHIRT: Coat = { colour: '#ffffff', gloss: 0, dye: DYE.clothes }
export const TROUSERS: Coat = { colour: '#3a3f47', gloss: 0 }

/** Where the joints of a body are. Left and right are mirrored, unless a side has its own place. */
export interface Posture {
  readonly hip: Point
  readonly chest: Point
  readonly neck: Point
  readonly head: Point
  /** For the left side, then the right side. */
  readonly elbows: readonly [Point, Point]
  readonly hands: readonly [Point, Point]
  readonly knees: readonly [Point, Point]
  readonly feet: readonly [Point, Point]
}

export type Headwear = 'hair' | 'cap' | 'helmet' | 'driver'

const slice = (at: Point, wide: number, high = wide): Slice => ({ at, wide, high })
const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
export const mirrored = ([x, y, z]: Point): readonly [Point, Point] => [
  [-Math.abs(x), y, z],
  [Math.abs(x), y, z],
]

/** The knee or elbow between two joints when both bones have a fixed length. `towards` says where it bends. */
export function bendAt(from: Point, to: Point, bone: number, towards: Point): Point {
  const middle = mix(from, to, 0.5)
  const half = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / 2
  const out = Math.sqrt(Math.max(0, bone * bone - half * half))
  return [middle[0] + towards[0] * out, middle[1] + towards[1] * out, middle[2] + towards[2] * out]
}

export function addTorso(
  shape: VehicleWriter,
  { hip, chest, neck }: Posture,
  shirt: Coat = SHIRT,
): void {
  shape.loft(
    [
      slice(hip, 0.15, 0.115),
      slice(mix(hip, chest, 0.35), 0.152, 0.112),
      slice(mix(hip, chest, 0.75), 0.17, 0.118),
      slice(chest, 0.188, 0.112),
      slice(mix(chest, neck, 0.55), 0.165, 0.086),
      slice(mix(chest, neck, 0.85), 0.085, 0.066),
    ],
    shirt,
    { sides: 16, steps: 3, square: 2.4, up: [0, 0, 1] },
  )
}

export function addHead(shape: VehicleWriter, { neck, head }: Posture, wears: Headwear): void {
  const [x, y, z] = head
  shape.loft([slice(neck, 0.052), slice(mix(neck, head, 0.7), 0.05)], SKIN, { sides: 10, steps: 1 })
  if (wears === 'helmet') {
    shape.ball([x, y + 0.02, z], [0.126, 0.14, 0.15], HELMET)
    shape.ball([x, y - 0.045, z - 0.034], [0.105, 0.08, 0.126], HELMET)
    shape.ball([x, y + 0.028, z - 0.027], [0.1245, 0.05, 0.14], VISOR)
    return
  }
  // The skull and a narrower chin.
  shape.ball([x, y + 0.02, z], [0.076, 0.098, 0.095], SKIN)
  shape.ball([x, y - 0.045, z - 0.022], [0.056, 0.062, 0.066], SKIN)
  if (wears === 'cap' || wears === 'driver') {
    const cloth = wears === 'cap' ? CAP : { colour: '#3d4148', gloss: 0.12 }
    shape.ball([x, y + 0.066, z + 0.006], [0.085, 0.066, 0.103], cloth)
    shape.block([x, y + 0.058, z - 0.112], [0.12, 0.012, 0.075], wears === 'cap' ? CAP : HAIR)
  } else shape.ball([x, y + 0.046, z + 0.018], [0.083, 0.086, 0.098], HAIR)
  if (!shape.fine) return
  shape.ball([x, y - 0.002, z - 0.098], [0.012, 0.02, 0.016], SKIN)
  // Only some of the older men have a moustache.
  shape.ball([x, y - 0.036, z - 0.085], [0.026, 0.006, 0.006], wears === 'cap' ? HAIR : LIPS)
  for (const side of [-1, 1]) {
    shape.ball([x + side * 0.03, y + 0.03, z - 0.088], [0.017, 0.005, 0.008], HAIR)
    shape.ball([x + side * 0.03, y + 0.014, z - 0.087], [0.011, 0.007, 0.006], HAIR)
    shape.ball([x + side * 0.077, y + 0.005, z + 0.004], [0.01, 0.026, 0.017], SKIN)
  }
}

export function addArm(
  shape: VehicleWriter,
  { chest, neck, elbows, hands }: Posture,
  side: 0 | 1,
  sleeve: Coat = SHIRT,
): void {
  const s = side === 0 ? -1 : 1
  const shoulder: Point = [
    chest[0] + s * 0.178,
    mix(chest, neck, 0.42)[1],
    mix(chest, neck, 0.42)[2],
  ]
  const [elbow, hand] = [elbows[side], hands[side]]
  shape.loft(
    [
      slice([shoulder[0] - s * 0.05, shoulder[1] + 0.012, shoulder[2]], 0.046),
      slice(shoulder, 0.057),
      slice(mix(shoulder, elbow, 0.55), 0.05),
      slice(elbow, 0.042),
      slice(mix(elbow, hand, 0.45), 0.038),
    ],
    sleeve,
    { sides: 10, steps: 3 },
  )
  shape.loft([slice(mix(elbow, hand, 0.4), 0.032), slice(mix(elbow, hand, 0.92), 0.025)], SKIN, {
    ...{ sides: 8, steps: 1 },
  })
  shape.ball(hand, [0.036, 0.034, 0.046], SKIN)
}

export function addLeg(
  shape: VehicleWriter,
  { hip, knees, feet }: Posture,
  side: 0 | 1,
  cloth: Coat = TROUSERS,
): void {
  const s = side === 0 ? -1 : 1
  const top: Point = [hip[0] + s * 0.078, hip[1] - 0.005, hip[2]]
  const [knee, foot] = [knees[side], feet[side]]
  const ankle: Point = [foot[0], foot[1] + 0.075, foot[2] + 0.05]
  shape.loft(
    [
      slice(top, 0.088),
      slice(mix(top, knee, 0.5), 0.076),
      slice(knee, 0.06),
      slice(mix(knee, ankle, 0.45), 0.055),
      slice(ankle, 0.046),
    ],
    cloth,
    { sides: 10, steps: 3 },
  )
  shape.loft(
    [
      slice([foot[0], foot[1] + 0.045, foot[2] + 0.09], 0.036, 0.04),
      slice([foot[0], foot[1] + 0.045, foot[2] + 0.03], 0.044, 0.044),
      slice([foot[0], foot[1] + 0.03, foot[2] - 0.08], 0.046, 0.03),
      slice([foot[0], foot[1] + 0.022, foot[2] - 0.16], 0.032, 0.02),
    ],
    SHOES,
    { sides: 10, steps: 2, square: 2.4 },
  )
}

export function addPerson(
  shape: VehicleWriter,
  posture: Posture,
  wears: Headwear,
  { shirt = SHIRT, trousers = TROUSERS }: { shirt?: Coat; trousers?: Coat } = {},
): void {
  addTorso(shape, posture, shirt)
  addHead(shape, posture, wears)
  for (const side of [0, 1] as const) {
    addArm(shape, posture, side, shirt)
    addLeg(shape, posture, side, trousers)
  }
}

/** Sitting upright on a bench or a chair whose seat is at `hip`. */
export function seated([x, y, z]: Point, hands: Point = [0.12, 0.12, -0.32]): Posture {
  const place = ([a, b, c]: Point): readonly [Point, Point] => [
    [x - a, y + b, z + c],
    [x + a, y + b, z + c],
  ]
  return {
    hip: [x, y + 0.09, z],
    chest: [x, y + 0.43, z + 0.03],
    neck: [x, y + 0.6, z + 0.02],
    head: [x, y + 0.74, z - 0.005],
    elbows: place([0.25, 0.24, -0.02]),
    hands: place(hands),
    knees: place([0.12, 0.09, -0.42]),
    feet: place([0.12, -0.36, -0.42]),
  }
}
