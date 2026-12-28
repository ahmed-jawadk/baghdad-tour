/** A light motorcycle with a round headlight and a long seat. Our own design, measured in metres. */
import type { BufferGeometry } from 'three/webgpu'
import { BIKE } from '@/config/ride.ts'
import { ShapeWriter, type Finish, type Point, type Slice } from './shape-writer.ts'

/** The colour of your motorcycle. Other people have the same model in other colours. */
export const PAINT: Finish = { colour: '#1c6f75', gloss: 0.55 }
const CREAM: Finish = { colour: '#e9dfc6', gloss: 0.5 }
const CHROME: Finish = { colour: '#c4c8cb', gloss: 1 }
const STEEL: Finish = { colour: '#8f9294', gloss: 0.55 }
const ALUMINIUM: Finish = { colour: '#84878a', gloss: 0.45 }
const FRAME: Finish = { colour: '#1b1b1c', gloss: 0.4 }
const RUBBER: Finish = { colour: '#1a1918', gloss: 0.06 }
const VINYL: Finish = { colour: '#221f1e', gloss: 0.22 }
const AMBER: Finish = { colour: '#e08a1e', gloss: 0.6 }
const PLATE: Finish = { colour: '#e6e3da', gloss: 0.2 }

const AXLE = BIKE.wheelbase / 2
const HIGH = BIKE.wheelRadius
const SIDES = [-1, 1] as const
const slice = (at: Point, wide: number, high = wide): Slice => ({ at, wide, high })

/** Where the handlebar turns: a point on the steering axis, and the angle at which the axis leans back. */
export const STEERING = { at: [0, 0.8, -0.43] as Point, rake: 0.38 }

/** Both wheels are drawn around their own axle. */
export function wheelShape(front: boolean): BufferGeometry {
  const shape = new ShapeWriter()
  addWheel(shape, front)
  return shape.finish()
}

export function addWheel(shape: ShapeWriter, front: boolean, spokes = 32): void {
  const middle: Point = [0, 0, 0]
  const tyre = front ? 0.038 : 0.046
  shape.ring(middle, HIGH - tyre, [tyre, tyre], RUBBER, { square: 2.4 })
  shape.ring(middle, HIGH - tyre * 1.95, [tyre * 0.72, 0.009], CHROME, { square: 3 })
  const hub = front ? 0.062 : 0.074
  shape.turned(
    middle,
    [
      [-0.062, 0.02],
      [-0.055, hub],
      [-0.028, hub],
      [-0.02, 0.034],
      [0.02, 0.034],
      [0.028, hub * 0.8],
      [0.05, hub * 0.8],
      [0.06, 0.02],
    ],
    ALUMINIUM,
  )
  for (let i = 0; i < spokes; i++) {
    const side = i % 2 ? 1 : -1
    const angle = (i / spokes) * Math.PI * 2
    // Spokes don't point at the middle. They leave the hub sideways, half of them each way.
    const start = angle + (i % 4 < 2 ? 0.75 : -0.75)
    const rim = HIGH - tyre * 2
    shape.tube(
      [
        [side * 0.03, Math.sin(start) * hub * 0.72, -Math.cos(start) * hub * 0.72],
        [side * 0.006, Math.sin(angle) * rim, -Math.cos(angle) * rim],
      ],
      0.0019,
      CHROME,
      3,
      1,
    )
  }
  if (!front) shape.ring([-0.07, 0, 0], 0.082, [0.003, 0.012], STEEL, { square: 4 })
}

/** Fork, front mudguard, headlight and handlebar: everything that turns with the front wheel. */
export function steeringShape(): BufferGeometry {
  const shape = new ShapeWriter()
  addSteering(shape)
  return shape.finish()
}

export function addSteering(shape: ShapeWriter): void {
  for (const side of SIDES) {
    const x = side * 0.082
    shape.tube(
      [
        [x, HIGH, -AXLE],
        [x, 0.58, -0.535],
      ],
      0.024,
      ALUMINIUM,
      12,
      1,
    )
    shape.tube(
      [
        [x, 0.56, -0.543],
        [x, 0.9, -0.412],
      ],
      0.0165,
      CHROME,
      12,
      1,
    )
    shape.ball([x, HIGH, -AXLE], [0.026, 0.03, 0.034], ALUMINIUM)
    shape.tube(
      [
        [x * 0.95, 0.5, -0.57],
        [side * 0.052, 0.66, -0.585],
      ],
      0.006,
      CHROME,
      6,
      1,
    )
    // Grip, lever, mirror and indicator.
    shape.tube(
      [
        [side * 0.27, 1.022, -0.345],
        [side * 0.385, 1.012, -0.29],
      ],
      0.0175,
      RUBBER,
      12,
      1,
    )
    shape.tube(
      [
        [side * 0.25, 1.03, -0.372],
        [side * 0.3, 1.012, -0.392],
        [side * 0.375, 1.0, -0.348],
      ],
      0.0052,
      CHROME,
      6,
    )
    shape.tube(
      [
        [side * 0.235, 1.03, -0.36],
        [side * 0.255, 1.12, -0.37],
        [side * 0.3, 1.205, -0.355],
      ],
      0.0048,
      CHROME,
      6,
    )
    shape.ball([side * 0.318, 1.23, -0.352], [0.058, 0.046, 0.014], FRAME)
    shape.ball([side * 0.318, 1.23, -0.342], [0.052, 0.04, 0.006], CHROME)
    shape.tube(
      [
        [side * 0.075, 0.79, -0.5],
        [side * 0.155, 0.79, -0.505],
      ],
      0.006,
      FRAME,
      6,
      1,
    )
    shape.ball([side * 0.175, 0.79, -0.51], [0.024, 0.027, 0.033], AMBER)
  }
  shape.box([0, 0.885, -0.42], [0.21, 0.026, 0.065], ALUMINIUM)
  shape.box([0, 0.73, -0.478], [0.2, 0.032, 0.06], FRAME)
  shape.tube(
    [
      [-0.38, 1.012, -0.292],
      [-0.25, 1.028, -0.355],
      [-0.12, 0.945, -0.405],
      [0, 0.925, -0.41],
      [0.12, 0.945, -0.405],
      [0.25, 1.028, -0.355],
      [0.38, 1.012, -0.292],
    ],
    0.0112,
    CHROME,
    10,
    5,
  )
  shape.ring([0, HIGH, -AXLE], HIGH + 0.022, [0.052, 0.006], PAINT, {
    from: 12,
    to: 158,
    square: 2.6,
  })
  // Headlight: a bowl that is open to the front, a chrome ring and the glass.
  shape.loft(
    [
      slice([0, 0.795, -0.475], 0.03),
      slice([0, 0.797, -0.505], 0.074),
      slice([0, 0.8, -0.55], 0.092),
      slice([0, 0.8, -0.585], 0.094),
    ],
    PAINT,
    { sides: 24, steps: 3 },
  )
  shape.loft([slice([0, 0.8, -0.582], 0.097), slice([0, 0.8, -0.598], 0.094)], CHROME, {
    sides: 24,
    steps: 1,
  })
  shape.ball([0, 0.8, -0.594], [0.082, 0.082, 0.018], { colour: '#f7f0dc', gloss: 0.8, lamp: 1 })
  // Two round instruments.
  for (const side of SIDES) {
    shape.loft(
      [slice([side * 0.05, 0.915, -0.468], 0.034), slice([side * 0.05, 0.962, -0.45], 0.038)],
      FRAME,
      { sides: 18, steps: 1 },
    )
    shape.loft(
      [slice([side * 0.05, 0.962, -0.45], 0.037), slice([side * 0.05, 0.966, -0.4485], 0.034)],
      CREAM,
      { sides: 18, steps: 1 },
    )
  }
}

/** Frame, engine, tank, seat and everything else that stays in one piece. */
export function addBody(shape: ShapeWriter): void {
  // Tank, with a cream band on both sides.
  const tank = (grow: number, finish: Finish, from = 0, to = 6): void =>
    shape.loft(
      [
        slice([0, 0.835, -0.385], 0.05 + grow, 0.055 + grow),
        slice([0, 0.842, -0.34], 0.1 + grow, 0.088 + grow),
        slice([0, 0.848, -0.25], 0.133 + grow, 0.104 + grow),
        slice([0, 0.838, -0.13], 0.132 + grow, 0.098 + grow),
        slice([0, 0.815, -0.03], 0.1 + grow, 0.076 + grow),
        slice([0, 0.798, 0.03], 0.066 + grow, 0.048 + grow),
      ].slice(from, to),
      finish,
      { sides: 28, steps: 5, square: 2.5 },
    )
  tank(0, PAINT)
  for (const side of SIDES)
    shape.loft(
      [
        slice([side * 0.105, 0.832, -0.335], 0.012, 0.01),
        slice([side * 0.13, 0.834, -0.25], 0.012, 0.022),
        slice([side * 0.128, 0.826, -0.13], 0.012, 0.02),
        slice([side * 0.098, 0.812, -0.04], 0.012, 0.008),
      ],
      CREAM,
      { sides: 12, steps: 4 },
    )
  shape.loft(
    [slice([0, 0.94, -0.24], 0.034, 0.034), slice([0, 0.962, -0.243], 0.03, 0.03)],
    CHROME,
    { sides: 18, steps: 1 },
  )

  // Seat, a little higher at the back, with a chrome strip along its foot.
  shape.loft(
    [
      slice([0, 0.806, -0.02], 0.075, 0.03),
      slice([0, 0.81, 0.05], 0.112, 0.042),
      slice([0, 0.803, 0.2], 0.13, 0.045),
      slice([0, 0.815, 0.4], 0.132, 0.05),
      slice([0, 0.832, 0.56], 0.122, 0.048),
      slice([0, 0.838, 0.64], 0.085, 0.032),
    ],
    VINYL,
    { sides: 24, steps: 5, square: 3 },
  )
  for (const side of SIDES)
    shape.tube(
      [
        [side * 0.1, 0.774, 0],
        [side * 0.132, 0.768, 0.2],
        [side * 0.132, 0.78, 0.45],
        [side * 0.09, 0.8, 0.64],
      ],
      0.0055,
      CHROME,
      6,
    )

  // Frame.
  shape.tube(
    [
      [0, 0.8, -0.43],
      [0, 0.76, -0.2],
      [0, 0.73, 0.1],
    ],
    0.024,
    FRAME,
    10,
  )
  shape.tube(
    [
      [0, 0.76, -0.43],
      [0, 0.5, -0.31],
      [0, 0.3, -0.21],
    ],
    0.018,
    FRAME,
    10,
  )
  shape.tube(
    [
      [0, 0.88, -0.405],
      [0, 0.7, -0.476],
    ],
    0.03,
    FRAME,
    14,
    1,
  )
  for (const side of SIDES) {
    shape.tube(
      [
        [side * 0.03, 0.73, 0.06],
        [side * 0.1, 0.735, 0.2],
        [side * 0.105, 0.755, 0.66],
      ],
      0.012,
      FRAME,
    )
    shape.tube(
      [
        [side * 0.09, 0.73, 0.1],
        [side * 0.095, 0.36, 0.13],
      ],
      0.014,
      FRAME,
      8,
      1,
    )
    shape.tube(
      [
        [side * 0.1, 0.5, 0.14],
        [side * 0.105, 0.745, 0.5],
      ],
      0.011,
      FRAME,
      8,
      1,
    )
    // Rear arm, spring and footrest.
    shape.tube(
      [
        [side * 0.088, 0.35, 0.12],
        [side * 0.092, HIGH, AXLE + 0.03],
      ],
      0.0165,
      FRAME,
      10,
      1,
    )
    shape.tube(
      [
        [side * 0.118, 0.34, 0.6],
        [side * 0.118, 0.74, 0.47],
      ],
      0.0115,
      CHROME,
      10,
      1,
    )
    for (let i = 0; i < 8; i++) {
      const t = 0.3 + i * 0.072
      shape.loft(
        [
          slice([side * 0.118, 0.34 + 0.4 * t, 0.6 - 0.13 * t], 0.026),
          slice([side * 0.118, 0.349 + 0.4 * t, 0.597 - 0.13 * t], 0.026),
        ],
        STEEL,
        { sides: 12, steps: 1 },
      )
    }
    shape.tube(
      [
        [side * 0.09, 0.3, 0.02],
        [side * 0.15, 0.3, 0.02],
      ],
      0.009,
      FRAME,
      8,
      1,
    )
    shape.tube(
      [
        [side * 0.15, 0.302, 0.02],
        [side * 0.245, 0.302, 0.02],
      ],
      0.0155,
      RUBBER,
      10,
      1,
    )
    // Side covers below the seat.
    shape.loft(
      [
        slice([side * 0.112, 0.63, 0.08], 0.01, 0.045),
        slice([side * 0.126, 0.632, 0.14], 0.013, 0.08),
        slice([side * 0.126, 0.64, 0.24], 0.013, 0.078),
        slice([side * 0.115, 0.67, 0.34], 0.01, 0.04),
      ],
      PAINT,
      { sides: 16, steps: 4, square: 2.8 },
    )
    shape.tube(
      [
        [side * 0.06, 0.7, 0.8],
        [side * 0.14, 0.7, 0.805],
      ],
      0.006,
      FRAME,
      6,
      1,
    )
    shape.ball([side * 0.16, 0.7, 0.81], [0.024, 0.027, 0.033], AMBER)
  }

  // Engine: crankcase, round covers, cylinder with cooling fins, head and carburettor.
  shape.box([0, 0.365, -0.03], [0.21, 0.19, 0.36], ALUMINIUM, 4)
  shape.box([0, 0.275, -0.06], [0.16, 0.05, 0.26], ALUMINIUM, 4)
  for (const side of SIDES) {
    shape.turned(
      [side * 0.1, 0.37, -0.09],
      [
        [0, 0.094],
        [side * 0.032, 0.092],
        [side * 0.044, 0.074],
        [side * 0.05, 0.03],
      ],
      side > 0 ? ALUMINIUM : STEEL,
    )
    shape.turned(
      [side * 0.1, 0.36, 0.075],
      [
        [0, 0.062],
        [side * 0.022, 0.06],
        [side * 0.03, 0.03],
      ],
      ALUMINIUM,
    )
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    const size = i > 6 ? 0.135 : 0.165
    shape.box([0, 0.468 + t * 0.185, -0.1 - t * 0.045], [size, 0.0085, size * 1.05], ALUMINIUM, 5)
  }
  shape.box([0, 0.55, -0.12], [0.112, 0.2, 0.115], FRAME, 3)
  shape.box([0, 0.678, -0.15], [0.1, 0.045, 0.13], ALUMINIUM, 4)
  shape.tube(
    [
      [0, 0.6, -0.06],
      [0, 0.61, 0.05],
    ],
    0.03,
    STEEL,
    12,
    1,
  )
  shape.box([0, 0.6, 0.1], [0.13, 0.13, 0.1], FRAME, 4)

  // Exhaust, on the right.
  shape.tube(
    [
      [0.03, 0.625, -0.2],
      [0.05, 0.6, -0.285],
      [0.095, 0.46, -0.325],
      [0.12, 0.3, -0.245],
      [0.13, 0.255, -0.1],
      [0.138, 0.262, 0.12],
    ],
    0.0185,
    CHROME,
    14,
    6,
  )
  shape.loft(
    [
      slice([0.138, 0.262, 0.1], 0.02),
      slice([0.145, 0.272, 0.2], 0.036),
      slice([0.155, 0.31, 0.5], 0.043),
      slice([0.162, 0.348, 0.79], 0.04),
      slice([0.163, 0.356, 0.84], 0.024),
    ],
    CHROME,
    { sides: 20, steps: 4 },
  )
  shape.loft([slice([0.163, 0.356, 0.835], 0.017), slice([0.164, 0.358, 0.856], 0.016)], FRAME, {
    sides: 12,
    steps: 1,
  })

  // Chain cover on the left, rear mudguard, lamp, empty number plate and a luggage rack.
  shape.loft(
    [
      slice([-0.092, 0.42, 0.08], 0.008, 0.025),
      slice([-0.094, 0.42, 0.35], 0.009, 0.035),
      slice([-0.094, 0.4, 0.66], 0.008, 0.02),
    ],
    CHROME,
    { sides: 10, steps: 3, square: 3 },
  )
  shape.ring([0, HIGH, AXLE], HIGH + 0.05, [0.07, 0.007], PAINT, {
    from: 60,
    to: 178,
    square: 2.6,
  })
  shape.box([0, 0.715, 0.835], [0.105, 0.07, 0.06], { colour: '#a3120d', gloss: 0.6, lamp: 2 }, 4)
  shape.box([0, 0.605, 0.905], [0.17, 0.11, 0.008], PLATE, 7)
  // The arm that holds lamp, indicators and plate.
  shape.tube(
    [
      [0, 0.745, 0.6],
      [0, 0.722, 0.76],
      [0, 0.69, 0.86],
      [0, 0.6, 0.897],
    ],
    0.013,
    FRAME,
  )
  for (const side of SIDES)
    shape.tube(
      [
        [side * 0.1, 0.77, 0.56],
        [side * 0.105, 0.852, 0.68],
        [side * 0.09, 0.86, 0.9],
      ],
      0.0075,
      CHROME,
      8,
    )
  for (const z of [0.7, 0.78, 0.86, 0.9])
    shape.tube(
      [
        [-0.1, 0.857, z],
        [0.1, 0.857, z],
      ],
      0.006,
      CHROME,
      6,
      1,
    )
  // Side stand, folded up.
  shape.tube(
    [
      [-0.1, 0.26, 0],
      [-0.13, 0.21, 0.22],
    ],
    0.009,
    FRAME,
    8,
    1,
  )
}
