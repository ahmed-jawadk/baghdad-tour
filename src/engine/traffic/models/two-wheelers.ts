import { addBody, addSteering, addWheel, PAINT } from '@/engine/ride/model/bike-shape.ts'
import { VEHICLE_TYPES } from '@/config/traffic.ts'
import type { Point } from '@/engine/ride/model/shape-writer.ts'
import { addArm, addHead, addLeg, addTorso, bendAt, mirrored, type Posture } from './person.ts'
import {
  BLACK,
  BRAKE_LIGHT,
  CHROME,
  DYE,
  PAINTED,
  STEEL,
  TYRE,
  VehicleWriter,
  type Coat,
  type ModelData,
} from './vehicle-writer.ts'

const SADDLE: Coat = { colour: '#2a211b', gloss: 0.25 }

/** The same motorcycle as yours, in other colours and with other people. */
export function motorcycle(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness, { [PAINT.colour]: DYE.paint })
  const { wheelbase, wheelRadius } = VEHICLE_TYPES.motorcycle
  for (const [front, z] of [
    [true, -wheelbase / 2],
    [false, wheelbase / 2],
  ] as const)
    shape.rolling([z, wheelRadius], wheelRadius, () => {
      const wheel = new Moved(shape, [0, wheelRadius, z])
      addWheel(wheel, front, shape.fine ? 20 : 6)
    })
  if (shape.fine) {
    addBody(shape)
    addSteering(shape)
  } else addSimpleBody(shape)
  const posture: Posture = {
    ...{
      hip: [0, 0.92, 0.23],
      chest: [0, 1.26, 0.13],
      neck: [0, 1.42, 0.075],
      head: [0, 1.56, 0.03],
    },
    ...{ elbows: mirrored([0.3, 1.13, -0.03]), hands: mirrored([0.325, 1.04, -0.3]) },
    ...{ knees: mirrored([0.176, 0.77, -0.185]), feet: mirrored([0.19, 0.32, -0.01]) },
  }
  addTorso(shape, posture)
  shape.eitherOr(
    () => addHead(shape, posture, 'helmet'),
    () => addHead(shape, posture, 'hair'),
  )
  for (const side of [0, 1] as const) {
    addArm(shape, posture, side)
    addLeg(shape, posture, side)
  }
  return shape.model()
}

/** Draws into another shape at another place. */
class Moved extends VehicleWriter {
  private readonly target: VehicleWriter
  private readonly by: Point

  constructor(target: VehicleWriter, by: Point) {
    super(target.fine ? 0.7 : 0.4)
    this.target = target
    this.by = by
  }

  override loft(...[slices, finish, options]: Parameters<VehicleWriter['loft']>): void {
    const [x, y, z] = this.by
    this.target.loft(
      slices.map(({ at, wide, high }) => ({ at: [at[0] + x, at[1] + y, at[2] + z], wide, high })),
      finish,
      options,
    )
  }

  override ring(...[at, radius, size, finish, options]: Parameters<VehicleWriter['ring']>): void {
    const [x, y, z] = this.by
    this.target.ring([at[0] + x, at[1] + y, at[2] + z], radius, size, finish, options)
  }
}

/** Tank, seat, engine and exhaust, for a motorcycle that is only a few pixels high. */
function addSimpleBody(shape: VehicleWriter): void {
  shape.block([0, 0.83, -0.18], [0.24, 0.17, 0.42], PAINTED)
  shape.block([0, 0.82, 0.32], [0.24, 0.09, 0.66], SADDLE)
  shape.block([0, 0.45, -0.04], [0.2, 0.42, 0.4], STEEL)
  shape.block([0.15, 0.32, 0.5], [0.07, 0.07, 0.7], CHROME)
  shape.block([0, 0.66, -0.52], [0.16, 0.7, 0.05], STEEL)
  shape.block([0, 1.02, -0.36], [0.7, 0.03, 0.04], CHROME)
  shape.block([0, 0.8, -0.58], [0.18, 0.18, 0.05], { colour: '#f7f0dc', gloss: 0.8, lamp: 1 })
  shape.block([0, 0.71, 0.84], [0.11, 0.07, 0.06], BRAKE_LIGHT)
  shape.block([0, 0.66, 0.74], [0.12, 0.03, 0.4], PAINTED)
}

const PEDAL = 0.165
const CRANK: Point = [0, 0.29, 0.1]

/** A simple city bicycle with a basket. The rider really pedals. */
export function bicycle(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness)
  const { wheelbase, wheelRadius: radius } = VEHICLE_TYPES.bicycle
  const [front, back] = [-wheelbase / 2, wheelbase / 2]
  for (const z of [front, back])
    shape.rolling([z, radius], radius, () => {
      shape.ring([0, radius, z], radius - 0.018, [0.018, 0.018], TYRE)
      shape.ring([0, radius, z], radius - 0.042, [0.011, 0.007], CHROME)
      const spokes = shape.fine ? 18 : 5
      for (let i = 0; i < spokes; i++) {
        const angle = (i / spokes) * Math.PI * 2
        const [y1, z1] = [Math.sin(angle) * (radius - 0.045), Math.cos(angle) * (radius - 0.045)]
        const x = i % 2 ? 0.024 : -0.024
        shape.tube(
          [
            [x, radius, z],
            [0, radius + y1, z + z1],
          ],
          shape.fine ? 0.0016 : 0.004,
          CHROME,
          3,
          1,
        )
      }
      shape.turned(
        [0, radius, z],
        [
          [-0.045, 0.02],
          [0.045, 0.02],
        ],
        STEEL,
        8,
      )
    })
  const pipe = (from: Point, to: Point, thick = 0.016, coat: Coat = PAINTED): void =>
    shape.tube([from, to], thick, coat, 8, 1)
  const [head, seat]: [Point, Point] = [
    [0, 0.84, -0.36],
    [0, 0.8, 0.27],
  ]
  pipe([0, 0.62, -0.42], CRANK, 0.019)
  pipe([0, 0.8, -0.37], [0, 0.72, 0.24])
  pipe(CRANK, seat)
  for (const side of [-1, 1]) {
    pipe([side * 0.02, 0.72, 0.245], [side * 0.045, radius, back], 0.009)
    pipe([side * 0.02, 0.29, 0.11], [side * 0.045, radius, back], 0.01)
    pipe([side * 0.045, radius, front], [side * 0.03, 0.64, -0.425], 0.011, CHROME)
    pipe([side * 0.24, 1.0, -0.26], [side * 0.33, 0.99, -0.17], 0.015, BLACK)
  }
  pipe([0, 0.6, -0.43], head, 0.02)
  pipe(head, [0, 0.98, -0.34], 0.013, CHROME)
  shape.tube(
    [
      [-0.3, 1.0, -0.22],
      [-0.2, 1.0, -0.3],
      [0, 0.98, -0.34],
      [0.2, 1.0, -0.3],
      [0.3, 1.0, -0.22],
    ],
    0.011,
    CHROME,
    8,
    3,
  )
  shape.loft(
    [
      { at: [0, 0.87, 0.14], wide: 0.03, high: 0.022 },
      { at: [0, 0.88, 0.26], wide: 0.075, high: 0.032 },
      { at: [0, 0.885, 0.37], wide: 0.1, high: 0.035 },
    ],
    SADDLE,
    { sides: 12, steps: 3, square: 2.6 },
  )
  pipe(seat, [0, 0.87, 0.285], 0.013, CHROME)
  shape.ring([0, radius, back], radius + 0.025, [0.026, 0.004], PAINTED, { from: 50, to: 185 })
  shape.ring([0, radius, front], radius + 0.025, [0.026, 0.004], PAINTED, { from: 15, to: 150 })
  shape.block([0, 0.735, 0.6], [0.13, 0.014, 0.36], STEEL)
  shape.block([0, 0.62, 0.86], [0.05, 0.04, 0.02], BRAKE_LIGHT)
  if (shape.fine) {
    // A wire basket in front of the handlebar.
    const [x, low, high, z0, z1] = [0.16, 0.76, 0.97, -0.72, -0.44]
    const wire: Coat = { colour: '#4a4743', gloss: 0.4 }
    for (const y of [low, (low + high) / 2, high])
      shape.tube(
        [
          [-x, y, z0],
          [x, y, z0],
          [x, y, z1],
          [-x, y, z1],
          [-x, y, z0],
        ],
        0.004,
        wire,
        4,
        1,
      )
    for (let i = 0; i <= 5; i++) {
      const at = -x + (i / 5) * 2 * x
      shape.tube(
        [
          [at, high, z0],
          [at, low, z0],
          [at, low, z1],
          [at, high, z1],
        ],
        0.003,
        wire,
        3,
        1,
      )
    }
  }
  const body: Posture = {
    ...{
      hip: [0, 0.99, 0.27],
      chest: [0, 1.32, 0.13],
      neck: [0, 1.48, 0.07],
      head: [0, 1.62, 0.02],
    },
    ...{ elbows: mirrored([0.29, 1.15, -0.01]), hands: mirrored([0.31, 1.02, -0.2]) },
    ...{ knees: mirrored([0.1, 0.8, -0.1]), feet: mirrored([0.1, 0.2, 0.05]) },
  }
  addTorso(shape, body)
  shape.eitherOr(
    () => addHead(shape, body, 'cap'),
    () => addHead(shape, body, 'hair'),
  )
  addArm(shape, body, 0)
  addArm(shape, body, 1)
  shape.cycle((moving, moment) => {
    const feet = [0, 1].map((side): Point => {
      const angle = moment + side * Math.PI
      const x = side ? 0.115 : -0.115
      return [x, CRANK[1] + Math.cos(angle) * PEDAL, CRANK[2] - Math.sin(angle) * PEDAL]
    }) as [Point, Point]
    const knees = feet.map((foot): Point => {
      const hip: Point = [foot[0] * 0.7, body.hip[1], body.hip[2]]
      return bendAt(hip, [foot[0], foot[1] + 0.08, foot[2] + 0.04], 0.44, [0, 0.35, -0.94])
    }) as [Point, Point]
    const place = {
      ...body,
      knees,
      feet: feet.map(([x, y, z]): Point => [x, y - 0.01, z + 0.02]) as [Point, Point],
    }
    for (const side of [0, 1] as const) {
      const [x, y, z] = feet[side]
      moving.tube(
        [
          [Math.sign(x) * 0.05, CRANK[1], CRANK[2]],
          [Math.sign(x) * 0.055, y, z],
        ],
        0.01,
        STEEL,
        6,
        1,
      )
      moving.block([x, y, z], [0.09, 0.022, 0.07], BLACK)
      addLeg(moving, place, side)
    }
  })
  return shape.model()
}

const WOOD: Coat = { colour: '#8a6a45', gloss: 0.05 }
const SACK: Coat = { colour: '#c9b68c', gloss: 0 }
const CARTON: Coat = { colour: '#a9804f', gloss: 0 }
const CRATE: Coat = { colour: '#ffffff', gloss: 0.25, dye: DYE.second }

/** A عربانة: a porter walks in front between the poles and pulls. */
export function handcart(roundness: number): ModelData {
  const shape = new VehicleWriter(roundness)
  const { wheelbase, wheelRadius: radius } = VEHICLE_TYPES.handcart
  const [man, axle] = [-wheelbase / 2, wheelbase / 2]
  for (const side of [-1, 1]) {
    shape.carWheel(side * 0.4, [axle, radius], radius, 0.09, STEEL)
    // The poles run from the bed to his hands.
    shape.tube(
      [
        [side * 0.33, 0.5, axle + 0.8],
        [side * 0.33, 0.52, axle - 0.6],
        [side * 0.3, 0.86, man + 0.16],
        [side * 0.3, 0.88, man - 0.12],
      ],
      0.02,
      PAINTED,
      8,
      4,
    )
    shape.block([side * 0.43, 0.63, axle + 0.02], [0.03, 0.16, 1.62], PAINTED)
  }
  shape.tube(
    [
      [-0.36, radius, axle],
      [0.36, radius, axle],
    ],
    0.018,
    STEEL,
    6,
    1,
  )
  shape.block([0, 0.545, axle + 0.02], [0.86, 0.035, 1.62], WOOD)
  for (const end of [-0.79, 0.83]) shape.block([0, 0.63, axle + end], [0.86, 0.16, 0.03], PAINTED)
  shape.eitherOr(
    () => {
      // Sacks.
      for (const [x, y, z, turn] of [
        [-0.2, 0.68, -0.4, 0],
        [0.2, 0.68, -0.38, 0.1],
        [-0.19, 0.68, 0.32, 0.08],
        [0.21, 0.68, 0.36, -0.06],
        [-0.02, 0.87, -0.05, 0.12],
        [0.03, 0.88, 0.45, -0.1],
      ] as const)
        shape.loft(
          [-0.34, -0.28, 0, 0.28, 0.34].map((at, i) => ({
            at: [x + turn * at, y, axle + z + at] as Point,
            wide: [0.09, 0.17, 0.2, 0.17, 0.09][i] ?? 0.1,
            high: [0.04, 0.095, 0.115, 0.095, 0.04][i] ?? 0.05,
          })),
          SACK,
          { sides: 12, steps: 2, square: 2.8 },
        )
    },
    () => {
      // Cartons and plastic crates.
      shape.block([-0.18, 0.76, axle - 0.46], [0.42, 0.38, 0.5], CARTON)
      shape.block([0.22, 0.72, axle - 0.44], [0.34, 0.3, 0.46], CRATE)
      shape.block([0.0, 0.74, axle + 0.12], [0.74, 0.34, 0.54], CARTON)
      shape.block([-0.17, 0.72, axle + 0.6], [0.38, 0.3, 0.36], CRATE)
      shape.block([0.2, 0.76, axle + 0.58], [0.34, 0.38, 0.36], CARTON)
      shape.block([-0.12, 1.06, axle - 0.1], [0.44, 0.26, 0.48], CRATE)
      shape.block([0.2, 1.02, axle + 0.34], [0.36, 0.22, 0.42], CARTON)
    },
  )
  const z = man
  const body: Posture = {
    ...{
      hip: [0, 0.93, z],
      chest: [0, 1.28, z - 0.07],
      neck: [0, 1.46, z - 0.11],
      head: [0, 1.6, z - 0.14],
    },
    ...{ elbows: mirrored([0.27, 1.1, z + 0.1]), hands: mirrored([0.29, 0.88, z + 0.04]) },
    ...{ knees: mirrored([0.09, 0.5, z]), feet: mirrored([0.09, 0, z]) },
  }
  addTorso(shape, body)
  shape.maybe(() => addHead(shape, body, 'cap'))
  addHead(shape, body, 'hair')
  addArm(shape, body, 0)
  addArm(shape, body, 1)
  shape.cycle((moving, moment) => {
    const feet = [0, 1].map((side): Point => {
      const angle = moment + side * Math.PI
      return [
        side ? 0.095 : -0.095,
        0.05 + Math.sin(angle) * 0.05,
        z - 0.04 - Math.cos(angle) * 0.27,
      ]
    }) as [Point, Point]
    const knees = feet.map(([x, y, foot]): Point =>
      bendAt([x, body.hip[1], z], [x, y + 0.08, foot + 0.05], 0.445, [0, 0.12, -0.99]),
    ) as [Point, Point]
    for (const side of [0, 1] as const) addLeg(moving, { ...body, knees, feet }, side)
  })
  return shape.model()
}
