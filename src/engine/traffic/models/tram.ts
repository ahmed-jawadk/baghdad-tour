import type { Point } from '@/engine/ride/model/shape-writer.ts'
import { VEHICLE_TYPES } from '@/config/traffic.ts'
import { addPerson, seated } from './person.ts'
import { placeOnSheet } from './print.ts'
import {
  BLACK,
  CHROME,
  HEADLIGHT,
  RUBBER,
  STEEL,
  VehicleWriter,
  type Coat,
  type ModelData,
} from './vehicle-writer.ts'

const RED: Coat = { colour: '#b0171b', gloss: 0.55 }
const CREAM: Coat = { colour: '#e8e0cd', gloss: 0.4 }
const ROOF: Coat = { colour: '#dcd6c8', gloss: 0.25 }
const WOOD: Coat = { colour: '#5a2a1c', gloss: 0.45 }
const LIGHT_WOOD: Coat = { colour: '#9a5a30', gloss: 0.3 }
const CEILING: Coat = { colour: '#d8b98a', gloss: 0.1 }
const LAMP_RED: Coat = { colour: '#d3281b', gloss: 0.6, lamp: 2 }
const UNIFORM: Coat = { colour: '#e7e5e0', gloss: 0 }

/** How far the bumper stands out in front, at a distance from the middle. */
const curve = (x: number): number => 0.1 - x * x * 0.18

type Plan = readonly (readonly [x: number, z: number])[]

/** Heights: floor, lower edge of the windows, their upper edge, and the edge of the roof. */
const [FLOOR, SILL, HEAD, EAVES] = [0.72, 1.42, 2.36, 2.66] as const
/** Half the length of the saloon, and of the whole tram without its bumpers. */
const [SALOON, END] = [2.75, 4.12] as const

/**
 * ترام الرشيد as it has run since 2026, read from photos: red below, cream above, brown window frames and a cab with
 * three windows at both ends. You can look through it, so it has benches, a driver and passengers.
 */
export function tram(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness)
  const { wheelbase, wheelRadius: radius, width } = VEHICLE_TYPES.tram
  const half = width / 2 - 0.04
  /** Seen from above: straight sides, and ends that become narrower with a flat middle. */
  const right: Plan = [
    [half, SALOON],
    [half - 0.03, SALOON + 0.72],
    [half - 0.26, END - 0.16],
    [0.52, END],
  ]
  // `right` runs over the back end only, so the front end is the same line mirrored.
  const ring: Plan = [
    ...right,
    ...[...right].reverse().map(([x, z]) => [-x, z] as const),
    ...right.map(([x, z]) => [-x, -z] as const),
    ...[...right].reverse().map(([x, z]) => [x, -z] as const),
  ]
  const count = ring.length
  const at = (i: number): readonly [number, number] => ring[(i + count) % count] ?? [0, 0]
  const scaled = (i: number, grow: number): readonly [number, number] => {
    const [x, z] = at(i)
    return [x + Math.sign(x) * grow, z + Math.sign(z) * grow]
  }
  /** A wall around the tram, or only a part of it, seen from both sides. */
  const wall = (
    low: number,
    high: number,
    coat: Coat,
    grow: number,
    inside: Coat | null,
    only?: (i: number) => boolean,
  ): void => {
    for (let i = 0; i < count; i++) {
      if (only && !only(i)) continue
      const [[ax, az], [bx, bz]] = [scaled(i, grow), scaled(i + 1, grow)]
      const out: Point = [az - bz, 0, bx - ax]
      const outwards: Point =
        out[0] * (ax + bx) + out[2] * (az + bz) > 0 ? out : [-out[0], 0, -out[2]]
      const points: Point[] = [
        [ax, low, az],
        [bx, low, bz],
        [bx, high, bz],
        [ax, high, az],
      ]
      shape.face(points, coat, outwards)
      if (inside)
        shape.face(
          points.map(([x, y, z]) => [x * 0.975, y, z * 0.992]),
          inside,
          [-outwards[0], 0, -outwards[2]],
        )
    }
  }
  /** A flat lid with the outline of the tram. */
  const lid = (y: number, grow: number, coat: Coat, up: 1 | -1, squeeze = 1): void =>
    shape.face(
      ring.map((_, i): Point => [
        scaled(i, grow)[0] * squeeze,
        y,
        scaled(i, grow)[1] * (squeeze < 1 ? 0.95 : 1),
      ]),
      coat,
      [0, up, 0],
    )

  const isDoor = (i: number): boolean => {
    const [[ax, az], [bx, bz]] = [at(i), at(i + 1)]
    const [x, z] = [Math.abs(ax + bx) / 2, Math.abs(az + bz) / 2]
    return x > half - 0.1 && z > SALOON && z < SALOON + 0.8
  }
  // Lower wall in red with cream lines, open at the four doors.
  const closed = (i: number): boolean => !isDoor(i)
  wall(0.36, SILL, RED, 0, WOOD, closed)
  wall(SILL - 0.02, SILL + 0.05, WOOD, 0.012, WOOD, closed)
  wall(0.36, 0.44, BLACK, 0.012, null, closed)
  for (const s of [-1, 1]) {
    const x = s * (half + 0.006)
    const line = (y0: number, y1: number, z0: number, z1: number): void =>
      shape.face(
        [
          [x, y0, z0],
          [x, y1, z0],
          [x, y1, z1],
          [x, y0, z1],
        ],
        CREAM,
        [s, 0, 0],
      )
    const panels = 4
    for (let i = 0; i < panels; i++) {
      const [z0, z1] = [
        -SALOON + (i / panels) * SALOON * 2 + 0.09,
        -SALOON + ((i + 1) / panels) * SALOON * 2 - 0.09,
      ]
      line(1.0, 1.33, z0, z1)
      line(0.56, 0.585, z0, z1)
      line(0.9, 0.925, z0, z1)
      line(0.56, 0.925, z0, z0 + 0.025)
      line(0.56, 0.925, z1 - 0.025, z1)
    }
  }

  // Window posts, a rail across the windows, and the board above them.
  const post = (x: number, z: number, thick = 0.07): void =>
    shape.block([x, (SILL + HEAD) / 2, z], [thick, HEAD - SILL, thick], WOOD)
  for (const s of [-1, 1])
    for (let i = 0; i <= 4; i++) post(s * (half - 0.03), -SALOON + (i / 4) * SALOON * 2)
  for (let i = 0; i < count; i++)
    if (Math.abs(at(i)[1]) > SALOON + 0.1) post(at(i)[0] * 0.97, at(i)[1] * 0.99)
  wall(
    1.98,
    2.02,
    WOOD,
    -0.02,
    WOOD,
    (i) => Math.abs(at(i)[1]) <= SALOON && Math.abs(at(i + 1)[1]) <= SALOON,
  )
  wall(HEAD - 0.03, HEAD + 0.05, WOOD, 0.012, WOOD)
  wall(HEAD + 0.02, EAVES, CREAM, 0, LIGHT_WOOD)

  // Roof: an edge that stands out, a low vault and the raised middle with its small windows.
  wall(EAVES - 0.02, EAVES + 0.09, CREAM, 0.1, null)
  lid(EAVES - 0.02, 0.1, CREAM, -1)
  lid(EAVES - 0.03, -0.03, CEILING, -1)
  const steps = 4
  for (let i = 0; i < steps; i++) {
    const level = (k: number): readonly [number, number] => {
      const angle = (k / steps) * (Math.PI / 2)
      return [0.55 + 0.45 * Math.cos(angle), EAVES + 0.09 + Math.sin(angle) * 0.17]
    }
    const [[wa, ya], [wb, yb]] = [level(i), level(i + 1)]
    for (let k = 0; k < count; k++) {
      const [[ax, az], [bx, bz]] = [scaled(k, 0.1), scaled(k + 1, 0.1)]
      const out: Point = [ax + bx, 1.2, (az + bz) * 0.3]
      shape.face(
        [
          [ax * wa, ya, az * (0.9 + 0.1 * wa)],
          [bx * wa, ya, bz * (0.9 + 0.1 * wa)],
          [bx * wb, yb, bz * (0.9 + 0.1 * wb)],
          [ax * wb, yb, az * (0.9 + 0.1 * wb)],
        ],
        ROOF,
        out,
      )
    }
  }
  lid(EAVES + 0.26, 0.1, ROOF, 1, 0.55)
  shape.block([0, EAVES + 0.36, 0], [1.16, 0.22, 5.4], CREAM)
  shape.block([0, EAVES + 0.485, 0], [1.3, 0.04, 5.6], ROOF)
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++)
      shape.block([s * 0.583, EAVES + 0.37, -2.36 + i * 0.675], [0.012, 0.12, 0.52], {
        colour: '#3a4a50',
        gloss: 0.8,
      })

  // Below the floor.
  shape.block([0, 0.42, 0], [1.7, 0.3, 4.6], RUBBER)
  shape.face(
    ring.map(([x, z]): Point => [x * 0.98, FLOOR, z * 0.99]),
    LIGHT_WOOD,
    [0, 1, 0],
  )
  shape.face(
    ring.map(([x, z]): Point => [x * 0.98, 0.38, z * 0.99]),
    RUBBER,
    [0, -1, 0],
  )
  for (const z of [-wheelbase / 2, wheelbase / 2])
    for (const s of [-1, 1]) shape.carWheel(s * 0.74, [z, radius], radius, 0.1, STEEL)

  for (const end of [-1, 1]) {
    /** Turns a place in front of the front cab into one at this end. */
    const place = ([x, y, z]: Point): Point => [end < 0 ? x : -x, y, end < 0 ? z : -z]
    const front = -END
    const across: Point = [end, 0, 0]
    const text = (
      middle: Point,
      wide: number,
      high: number,
      name: Parameters<typeof placeOnSheet>[0],
      coat: Coat,
    ): void =>
      shape.text(place(middle), [across[0] * wide, 0, 0], [0, high, 0], placeOnSheet(name), coat)
    // Doors: black folding gates.
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const z = SALOON + 0.05 + i * 0.105
        shape.block(place([s * (half - 0.03), 1.4, -z]), [0.02, 1.84, 0.022], BLACK)
        if (i < 6 && shape.fine)
          for (const [y0, y1] of [
            [0.6, 0.95],
            [1.2, 1.55],
            [1.8, 2.15],
          ] as const) {
            const x = s * (half - 0.03)
            shape.tube([place([x, y0, -z]), place([x, y1, -z - 0.105])], 0.007, BLACK, 4, 1)
            shape.tube([place([x, y1, -z]), place([x, y0, -z - 0.105])], 0.007, BLACK, 4, 1)
          }
      }
    // Bumper: red above, black below, curved.
    shape.loft(
      [-1.08, -0.8, 0, 0.8, 1.08].map((x) => ({
        at: place([x, 0.52, front - curve(x)]),
        wide: 0.07,
        high: 0.12,
      })),
      BLACK,
      { sides: 10, steps: 3, square: 5 },
    )
    shape.loft(
      [-1, -0.7, 0, 0.7, 1].map((x) => ({
        at: place([x, 0.73 - x * x * 0.07, front - curve(x) + 0.01]),
        wide: 0.06,
        high: 0.1 - x * x * 0.07,
      })),
      RED,
      { sides: 10, steps: 3, square: 4 },
    )
    // One large headlight and two small lamps.
    shape.loft(
      [
        { at: place([0, 1.08, front + 0.02]), wide: 0.15, high: 0.15 },
        { at: place([0, 1.08, front - 0.12]), wide: 0.15, high: 0.15 },
      ],
      BLACK,
      { sides: 20, steps: 1 },
    )
    shape.ball(place([0, 1.08, front - 0.11]), [0.12, 0.12, 0.035], HEADLIGHT)
    for (const s of [-1, 1])
      shape.ball(place([s * 0.36, 1.28, front - 0.01]), [0.05, 0.05, 0.04], LAMP_RED)
    // Its two ends of the line, on the slanted panels beside the lamp.
    for (const s of [-1, 1]) {
      const [x, z] = [(0.52 + half - 0.26) / 2, -(END - 0.08)]
      const slant = Math.atan2(0.16, half - 0.26 - 0.52)
      const [r, d] = [Math.cos(slant) * 0.13, Math.sin(slant) * 0.13]
      const board = (y: number, name: Parameters<typeof placeOnSheet>[0], high: number): void => {
        const middle = place([s * (x + 0.012), y, z - 0.014])
        const edge = place([r, 0, s * d])
        shape.text(middle, [-edge[0], 0, -edge[2]], [0, high, 0], placeOnSheet(name), RED)
      }
      board(1.26, 'line', 0.09)
      board(1.04, 'maidan', 0.07)
      board(0.88, 'rusafi', 0.07)
    }
    // The board on the roof between two round signal lamps.
    shape.block(place([0, EAVES + 0.42, front + 0.2]), [1.02, 0.3, 0.05], RED)
    for (const s of [-1, 1])
      shape.tube(
        [
          place([s * 0.45, EAVES + 0.05, front + 0.22]),
          place([s * 0.45, EAVES + 0.3, front + 0.21]),
        ],
        0.015,
        STEEL,
        5,
        1,
      )
    text([0, EAVES + 0.42, front + 0.17], 0.49, 0.138, 'tram', RED)
    for (const s of [-1, 1]) {
      shape.block(place([s * 0.7, EAVES + 0.42, front + 0.2]), [0.3, 0.36, 0.08], BLACK)
      shape.ball(place([s * 0.7, EAVES + 0.42, front + 0.16]), [0.115, 0.115, 0.035], LAMP_RED)
    }
    shape.tube(
      [place([0.1, HEAD, front - 0.02]), place([0.05, 1.8, front - 0.03])],
      0.01,
      BLACK,
      4,
      1,
    )
    // The driver's desk.
    shape.block(place([0, 1.1, front + 0.3]), [0.9, 0.62, 0.3], CREAM)
    shape.tube(
      [place([0.62, FLOOR, -SALOON - 0.05]), place([0.62, 2.3, -SALOON - 0.05])],
      0.018,
      CHROME,
      6,
      1,
    )
  }

  // Benches along both sides, people on them, and the driver.
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const z = -2.1 + i * 1.02
      shape.block([s * 0.66, 1.12, z], [0.66, 0.06, 0.42], LIGHT_WOOD)
      shape.block([s * 0.66, 1.4, z + 0.21], [0.66, 0.56, 0.04], LIGHT_WOOD)
      shape.block([s * 0.66, 0.92, z], [0.5, 0.36, 0.08], WOOD)
    }
  const clothes = [
    '#c9c4b8',
    '#4a5a6c',
    '#7d4a3c',
    '#2f3e36',
    '#b59a6a',
    '#6a6f78',
    '#8a5a6a',
  ] as const
  const people: readonly (readonly [x: number, z: number])[] = [
    [-0.8, -2.12],
    [0.62, -1.1],
    [0.88, -0.08],
    [-0.6, -0.08],
    [-0.84, 0.94],
    [0.7, 0.94],
    [0.6, 1.96],
  ]
  people.forEach(([x, z], i) =>
    addPerson(shape, seated([x, 1.14, z]), 'hair', {
      shirt: { colour: clothes[i] ?? '#777777', gloss: 0 },
    }),
  )
  addPerson(shape, seated([0, 1.18, -3.2], [0.22, 0.16, -0.42]), 'driver', { shirt: UNIFORM })
  return shape.model()
}
