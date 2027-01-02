/** What all minibuses have in common. Every one of them is described by its silhouette, and the parts find their place on it. */
import type { Point } from '@/engine/ride/model/shape-writer.ts'
import {
  BLACK,
  RUBBER,
  type Coat,
  type Hull,
  type Side,
  type VehicleWriter,
} from '../vehicle-writer.ts'

export const PLASTIC: Coat = { colour: '#3b3c3d', gloss: 0.25 }
export const GAP: Coat = { colour: '#50504e', gloss: 0.2 }
/** Both plates that can be read in the owner's photos are red. */
export const RED_PLATE: Coat = { colour: '#b93527', gloss: 0.2 }
export const CLEAR_LAMP: Coat = { colour: '#d8d6cf', gloss: 0.78 }

const BEVEL = 0.06
const SIDES = [-1, 1] as const

export interface Body extends Hull {
  /** From the front bumper over the roof to the rear bumper. */
  readonly outline: readonly Side[]
  /** Places of both axles. */
  readonly axles: readonly [front: number, back: number]
  readonly radius: number
}

/** A place on the front or the back: how far to the side and how high. */
type Spot = readonly [x: number, y: number]
type End = 'front' | 'back'

/** How far forward or back the body reaches at a height. */
function endAt({ outline }: Body, end: End, y: number): number {
  const way = end === 'front' ? outline : [...outline].reverse()
  for (let i = 0; i + 1 < way.length; i++) {
    const [[az, ay], [bz, by]] = [way[i] ?? [0, 0], way[i + 1] ?? [0, 0]]
    if (y >= ay && y <= by && by > ay) return az + ((bz - az) * (y - ay)) / (by - ay)
  }
  return way[0]?.[0] ?? 0
}

export const between = (from: Side, to: Side, t: number): Side => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
]

/** Flat panels that follow the slope of the front or the back, one on each side. */
export function addPanels(
  shape: VehicleWriter,
  body: Body,
  end: End,
  spots: readonly Spot[],
  finish: Coat,
  lift = 0.01,
): void {
  const out = end === 'front' ? -1 : 1
  for (const s of SIDES)
    shape.face(
      spots.map(([x, y]): Point => [s * x, y, endAt(body, end, y) + out * lift]),
      finish,
      [0, 0, out],
    )
}

/** A lamp or a strip that goes around the corner of the body: from `inner` beside the middle to `deep` metres along the side. */
export function addCorner(
  shape: VehicleWriter,
  body: Body,
  end: End,
  strip: { inner: number; deep: number; low: number; high: number; finish: Coat },
): void {
  const { inner, deep, low, high, finish } = strip
  const out = end === 'front' ? -1 : 1
  const lift = 0.01
  for (const s of SIDES) {
    const row = (y: number): [Point, Point, Point, Point] => {
      const [wide, z] = [body.half * body.taper(y), endAt(body, end, y)]
      return [
        [s * inner, y, z + out * lift],
        [s * (wide - BEVEL), y, z + out * lift],
        [s * (wide + lift), y, z - out * BEVEL],
        [s * (wide + lift), y, z - out * (BEVEL + deep)],
      ]
    }
    const [below, above] = [row(low), row(high)]
    const faces: readonly Point[] = [
      [0, 0, out],
      [s, 0, out],
      [s, 0, 0],
    ]
    faces.forEach((away, i) => {
      const corners = [below[i], below[i + 1], above[i + 1], above[i]]
      shape.face(
        corners.filter((corner) => corner !== undefined),
        finish,
        away,
      )
    })
  }
}

/** The gap around a door, or a line along the side. `which` is 1 for the side of the pavement only. */
export function addLine(
  shape: VehicleWriter,
  body: Body,
  [az, ay]: Side,
  [bz, by]: Side,
  finish: Coat = GAP,
  { thick = 0.006, lift = 0.004, which = 0 as 0 | 1 | -1 } = {},
): void {
  const length = Math.hypot(bz - az, by - ay) || 1
  const [nz, ny] = [(-(by - ay) / length) * thick, ((bz - az) / length) * thick]
  shape.side(
    body,
    [
      [az - nz, ay - ny],
      [az + nz, ay + ny],
      [bz + nz, by + ny],
      [bz - nz, by - ny],
    ],
    finish,
    lift,
    which,
  )
}

/** The lower part of the side in another colour. It leaves room for the wheels. */
export function addSill(
  shape: VehicleWriter,
  body: Body,
  [low, high]: readonly [number, number],
  finish: Coat,
): void {
  const around = { inner: body.half * 0.5, deep: 0.02, low, high, finish }
  addCorner(shape, body, 'front', around)
  addCorner(shape, body, 'back', around)
  const { axles, radius } = body
  const room = radius + 0.1
  const [start, end] = [endAt(body, 'front', high) + BEVEL, endAt(body, 'back', high) - BEVEL]
  const pieces: readonly (readonly [number, number])[] = [
    [start, axles[0] - room],
    [axles[0] + room, axles[1] - room],
    [axles[1] + room, end],
  ]
  for (const [from, to] of pieces)
    shape.side(
      body,
      [
        [from, low],
        [from, high],
        [to, high],
        [to, low],
      ],
      finish,
    )
}

/** Four wheels in dark arches, and the shadow below the floor. `lip` is the coloured edge of the arches. */
export function addWheels(shape: VehicleWriter, body: Body, rim: Coat, lip?: Coat): void {
  const { half, axles, radius } = body
  for (const z of axles) {
    shape.arch(body, [z, radius], radius + 0.07)
    for (const s of SIDES) {
      // A little outside of the body, because the dark arch lies on its surface and would hide the rim.
      shape.carWheel(s * (half - 0.08), [z, radius], radius, 0.2, rim)
      if (lip)
        shape.ring([s * (half - 0.005), radius, z], radius + 0.09, [0.02, 0.026], lip, {
          from: -12,
          to: 192,
          square: 3,
        })
    }
  }
  const [front, back] = [endAt(body, 'front', 0.3), endAt(body, 'back', 0.3)]
  shape.block([0, 0.27, (front + back) / 2], [half * 1.8, 0.08, back - front - 0.25], BLACK)
}

/** The windscreen in its dark frame, with two wipers. The two places are the lower and the upper edge of the glass. */
export function addWindscreen(
  shape: VehicleWriter,
  low: Side,
  high: Side,
  [wideLow, wideHigh]: readonly [number, number],
  glass: Coat,
): void {
  shape.across(low, high, [wideLow + 0.03, wideHigh + 0.03], RUBBER, 0.006)
  shape.across(
    between(low, high, 0.05),
    between(low, high, 0.96),
    [wideLow, wideHigh],
    glass,
    0.014,
  )
  if (!shape.fine) return
  const [foot, tip] = [between(low, high, 0.04), between(low, high, 0.3)]
  for (const x of [-0.56, 0.04])
    shape.tube(
      [
        [x, foot[1] + 0.02, foot[0] - 0.02],
        [x + 0.46, tip[1] + 0.02, tip[0] - 0.02],
      ],
      0.008,
      BLACK,
      4,
      1,
    )
}

/** A black mirror on an arm, on both sides. */
export function addMirrors(
  shape: VehicleWriter,
  { half }: Body,
  [x, y, z]: Point,
  size: Point,
): void {
  for (const s of SIDES) {
    shape.box([s * x, y, z], size, BLACK)
    if (shape.fine)
      shape.tube(
        [
          [s * (half - 0.05), y - size[1] * 0.3, z + 0.06],
          [s * x, y - size[1] * 0.3, z],
        ],
        0.013,
        BLACK,
        5,
        1,
      )
  }
}

/** The rack for everything that doesn't fit inside. Nearly every minibus in the photos has one. */
export function addRack(
  shape: VehicleWriter,
  rack: { from: number; to: number; half: number; roof: number; high: number; finish: Coat },
): void {
  const { from, to, half, roof, high, finish } = rack
  const [middle, long, top] = [(from + to) / 2, to - from, roof + high]
  for (const s of SIDES) shape.block([s * half, top, middle], [0.035, 0.035, long], finish)
  for (const z of [from, to]) shape.block([0, top, z], [half * 2, 0.035, 0.035], finish)
  if (!shape.fine) return
  const bars = Math.max(2, Math.round(long / 0.55))
  for (let i = 0; i <= bars; i++) {
    const z = from + (long * i) / bars
    shape.block([0, roof + high * 0.45, z], [half * 2, 0.022, 0.03], finish)
    for (const s of SIDES)
      shape.block([s * half, roof + high * 0.4, z], [0.025, high * 1.2, 0.03], finish)
  }
}
