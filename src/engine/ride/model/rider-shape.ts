import type { Finish, Point, ShapeWriter, Slice } from './shape-writer.ts'

const JACKET: Finish = { colour: '#4b4037', gloss: 0.12 }
const COLLAR: Finish = { colour: '#3b2a1f', gloss: 0.1 }
const JEANS: Finish = { colour: '#3c4652', gloss: 0 }
const SHOES: Finish = { colour: '#2a2320', gloss: 0.25 }
const GLOVES: Finish = { colour: '#2b2523', gloss: 0.12 }
const HELMET: Finish = { colour: '#efe6d0', gloss: 0.6 }
const VISOR: Finish = { colour: '#121518', gloss: 0.95 }
const STRIPE: Finish = { colour: '#1c6f75', gloss: 0.6 }

const slice = (at: Point, wide: number, high = wide): Slice => ({ at, wide, high })
const SIDES = [-1, 1] as const

/** A rider in a jacket and a helmet. The left leg has a second pose with its foot on the ground. */
export function addRider(shape: ShapeWriter): void {
  // Body from the seat to the neck, leaning slightly forward.
  shape.loft(
    [
      slice([0, 0.845, 0.235], 0.13, 0.1),
      slice([0, 0.93, 0.235], 0.168, 0.125),
      slice([0, 1.05, 0.205], 0.158, 0.112),
      slice([0, 1.2, 0.155], 0.18, 0.122),
      slice([0, 1.32, 0.105], 0.202, 0.114),
      slice([0, 1.395, 0.078], 0.176, 0.092),
      slice([0, 1.44, 0.06], 0.105, 0.075),
      slice([0, 1.462, 0.05], 0.064, 0.064),
    ],
    JACKET,
    { sides: 24, steps: 5, square: 2.4, up: [0, 0, 1] },
  )
  shape.loft(
    [slice([0, 0.875, 0.235], 0.172, 0.13), slice([0, 0.925, 0.235], 0.176, 0.133)],
    COLLAR,
    {
      ...{ sides: 24, steps: 1, square: 2.4, up: [0, 0, 1] as Point },
    },
  )
  shape.loft([slice([0, 1.43, 0.06], 0.082, 0.078), slice([0, 1.5, 0.03], 0.068, 0.068)], COLLAR, {
    ...{ sides: 18, steps: 1, up: [0, 0, 1] as Point },
  })
  for (const side of SIDES) {
    shape.loft(
      [
        slice([side * 0.12, 1.372, 0.085], 0.048),
        slice([side * 0.185, 1.352, 0.078], 0.063),
        slice([side * 0.232, 1.288, 0.045], 0.064),
        slice([side * 0.272, 1.205, 0], 0.057),
        slice([side * 0.306, 1.122, -0.06], 0.05),
        slice([side * 0.318, 1.075, -0.155], 0.046),
        slice([side * 0.325, 1.045, -0.262], 0.036),
      ],
      JACKET,
      { sides: 16, steps: 4 },
    )
    shape.loft(
      [
        slice([side * 0.325, 1.046, -0.255], 0.034),
        slice([side * 0.326, 1.036, -0.3], 0.044, 0.034),
        slice([side * 0.328, 1.024, -0.345], 0.04, 0.03),
      ],
      GLOVES,
      { sides: 14, steps: 3 },
    )
    addLeg(shape, side)
  }

  // Helmet: the shell, the part around the chin, a dark visor all the way to the sides, and a stripe.
  shape.ball([0, 1.62, 0], [0.128, 0.143, 0.152], HELMET)
  shape.ball([0, 1.553, -0.035], [0.107, 0.082, 0.128], HELMET)
  shape.ball([0, 1.628, -0.026], [0.1265, 0.052, 0.143], VISOR)
  shape.loft(
    [
      slice([0, 1.706, -0.127], 0.012, 0.004),
      slice([0, 1.752, -0.066], 0.02, 0.005),
      slice([0, 1.764, 0], 0.022, 0.005),
      slice([0, 1.75, 0.07], 0.02, 0.005),
      slice([0, 1.69, 0.137], 0.012, 0.004),
    ],
    STRIPE,
    { sides: 10, steps: 5 },
  )
}

function addLeg(shape: ShapeWriter, side: -1 | 1): void {
  const thigh: Slice[] = [
    slice([side * 0.075, 0.875, 0.25], 0.096),
    slice([side * 0.115, 0.862, 0.1], 0.09),
    slice([side * 0.158, 0.822, -0.08], 0.075),
    slice([side * 0.176, 0.77, -0.185], 0.066),
    slice([side * 0.18, 0.69, -0.18], 0.06),
    slice([side * 0.182, 0.53, -0.075], 0.053),
    slice([side * 0.182, 0.4, 0.015], 0.045),
  ]
  const shoe: Slice[] = [
    slice([side * 0.183, 0.4, 0.04], 0.04, 0.04),
    slice([side * 0.185, 0.355, 0.05], 0.045, 0.045),
    slice([side * 0.188, 0.338, -0.02], 0.045, 0.035),
    slice([side * 0.192, 0.33, -0.11], 0.043, 0.025),
    slice([side * 0.192, 0.325, -0.16], 0.03, 0.016),
  ]
  // Standing still, the left foot is on the street beside the bike.
  const thighDown: Slice[] = [
    slice([-0.075, 0.875, 0.25], 0.096),
    slice([-0.145, 0.852, 0.15], 0.09),
    slice([-0.215, 0.76, 0.045], 0.076),
    slice([-0.25, 0.66, -0.015], 0.066),
    slice([-0.268, 0.53, -0.02], 0.06),
    slice([-0.29, 0.33, 0.02], 0.052),
    slice([-0.305, 0.14, 0.055], 0.045),
  ]
  const shoeDown: Slice[] = [
    slice([-0.306, 0.13, 0.08], 0.04, 0.04),
    slice([-0.31, 0.062, 0.085], 0.045, 0.045),
    slice([-0.316, 0.045, 0.01], 0.045, 0.036),
    slice([-0.322, 0.034, -0.08], 0.043, 0.026),
    slice([-0.324, 0.028, -0.13], 0.03, 0.016),
  ]
  const left = side < 0
  shape.loft(thigh, JEANS, { sides: 16, steps: 4, ...(left && { rest: thighDown }) })
  shape.loft(shoe, SHOES, { sides: 14, steps: 4, square: 2.4, ...(left && { rest: shoeDown }) })
}
