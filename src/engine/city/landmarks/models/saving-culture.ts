import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { bronze, smooth, type Stuff } from '../kit/stuff.ts'
import { roundOf, type ModelBuilder } from '../model.ts'
import { bent, egg, limb, type Point, type Shape } from '../sculpt/shapes.ts'
import { skinOf } from '../sculpt/skin.ts'

const MAN: Stuff = { ...bronze, colour: rgb('#2f3234') }
const GRANITE = smooth('#8f8883')
const SEAL = smooth('#d3c6ab')
const CUT = smooth('#4b4032')

/** Radius and height of the round steps. The three lower ones are on the map, and they are the scale of all photos. */
const STEPS = [
  [5.25, 0.5],
  [4.2, 0.33],
  [3, 0.33],
  [1.74, 0.33],
] as const
const TOP = STEPS.reduce((sum, [, high]) => sum + high, 0)

/** The piece that still stands, and the upper piece that falls towards the man. Metres above the steps. */
const STUMP = { radius: 0.79, high: 1.05 } as const
const FALLING = { radius: 0.78, long: 4.56, lean: 0.3, right: 0.09, up: 1.33 } as const

/** A point on the falling piece. `turn` goes around it from its front to its right, `along` is metres from its lower end. */
function onSeal(turn: number, along: number, out = 0): Local {
  const [c, s] = [Math.cos(FALLING.lean), Math.sin(FALLING.lean)]
  const reach = FALLING.radius + out
  const [aside, front] = [Math.sin(turn) * reach, Math.cos(turn) * reach]
  return [FALLING.right + s * along + c * aside, front, TOP + FALLING.up + c * along - s * aside]
}

/** Wedges as in cuneiform: where the head of each one is, in metres aside and up, and where it points in quarter turns. */
type Wedge = readonly [aside: number, up: number, turn: number]
const SIGNS: readonly (readonly Wedge[])[] = [
  [
    [-0.24, 0.17, 0],
    [-0.24, -0.02, 0],
    [-0.24, -0.21, 0],
    [0.24, 0.24, -1],
  ],
  [
    [-0.18, 0.27, -1],
    [0.06, 0.27, -1],
    [-0.28, -0.2, 0.3],
    [0.06, -0.2, 0.3],
  ],
  [
    [-0.3, 0.04, 0],
    [-0.06, 0.26, -1],
    [0.2, 0.26, -1.3],
  ],
  [
    [-0.26, 0.22, -0.6],
    [0.02, 0.22, -0.6],
    [-0.14, -0.08, -0.6],
    [0.14, -0.08, -0.6],
  ],
]
/** Metres from the lower end where the rows of signs are, as in the photos. */
const ROWS = [0.45, 1.3, 2.45, 3.05, 4.0] as const
const AROUND = 6
const WEDGE = { long: 0.37, wide: 0.17 } as const

/** إنقاذ الثقافة: a man with five arms holds up a broken cylinder seal. */
export const buildSavingCulture: ModelBuilder = (site, { main, near, far, fine }) => {
  // The man stands in the south. In one photo the Ferris wheel of متنزه الزوراء is behind him, a little to the right.
  const model = new Shaper(main, site.x, site.y, (-104 * Math.PI) / 180)
  let up = 0
  for (const [radius, high] of STEPS) {
    model.turned(
      [0, 0, up === 0 ? -0.3 : up],
      stepOutline(radius, up === 0 ? high + 0.3 : high),
      48,
      GRANITE,
    )
    up += high
  }
  addSeal(model)
  const place: Local = [0, 0, TOP]
  if (fine) model.into(near).sculpture(skinOf(man, { cell: 0.05, melt: 0.08 }), place, MAN)
  model.into(far).sculpture(skinOf(man, { cell: 0.1, melt: 0.13 }), place, MAN)
  return [
    roundOf(model, [0, 0], STEPS[0][0], -0.5, STEPS[0][1]),
    roundOf(model, [0, 0], STEPS[1][0], STEPS[0][1], TOP),
    roundOf(model, [0.7, 0], 1.6, TOP, TOP + FALLING.up + FALLING.long),
  ]
}

/** The edge has two rings in the same place, so that the light shows it as a sharp corner. */
const stepOutline = (radius: number, high: number): (readonly [number, number])[] => [
  [0, radius],
  [high - 0.001, radius],
  [high, radius - 0.001],
  [high + 0.001, 0.02],
]

function addSeal(model: Shaper): void {
  model.turned(
    [0, 0, TOP],
    [
      [0, STUMP.radius],
      [STUMP.high - 0.08, STUMP.radius],
      [STUMP.high, STUMP.radius - 0.1],
      [STUMP.high - 0.05, 0.02],
    ],
    32,
    SEAL,
  )
  // The dark core that is left between both pieces.
  model.rod([0, 0, TOP + STUMP.high - 0.1], onSeal(0, 0.25, -FALLING.radius), 0.3, CUT, 10)
  const axis = (along: number): Local => onSeal(0, along, -FALLING.radius)
  model.rod(axis(0), axis(FALLING.long), FALLING.radius, SEAL, 36)
  const rim = (along: number): Local[] =>
    Array.from({ length: 36 }, (_, i) => onSeal((i / 36) * Math.PI * 2, along))
  model.face(rim(FALLING.long).reverse(), SEAL)
  model.face(rim(0), SEAL)
  ROWS.forEach((along, row) => {
    for (let i = 0; i < AROUND; i++) {
      const turn = ((i + (row % 2) / 2) / AROUND) * Math.PI * 2
      for (const wedge of SIGNS[(row * 3 + i) % SIGNS.length] ?? [])
        addWedge(model, turn, along, wedge)
    }
  })
}

/** These are single wedges and no readable text, because we can't check every sign in the photos. */
function addWedge(model: Shaper, turn: number, along: number, [aside, up, points]: Wedge): void {
  const [c, s] = [Math.cos((points * Math.PI) / 2), Math.sin((points * Math.PI) / 2)]
  const spot = (forward: number, left: number): Local =>
    onSeal(
      turn + (aside + forward * c - left * s) / FALLING.radius,
      along + up + forward * s + left * c,
      0.02,
    )
  const half = WEDGE.wide / 2
  model.face([spot(0, half), spot(0, -half), spot(WEDGE.long, 0)], CUT)
}

/** One arm from the shoulder over the elbow to a flat hand with spread fingers on the seal. */
function arm(shoulder: Point, elbow: Point, hand: Point): Shape[] {
  const [hx, hy, hz] = hand
  const between = (a: Point, b: Point, share: number): Point => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share,
    a[2] + (b[2] - a[2]) * share,
  ]
  return [
    ...bent([
      [...shoulder, 0.19],
      [...between(shoulder, elbow, 0.45), 0.155],
      [...elbow, 0.1],
      [...between(elbow, hand, 0.3), 0.118],
      [hx + 0.08, hy - 0.06, hz, 0.055],
    ]),
    egg([hx + 0.01, hy + 0.04, hz], [0.06, 0.12, 0.12]),
    ...[-0.15, -0.05, 0.05, 0.15].map((spread) =>
      limb(
        [hx, hy + 0.1, hz + spread * 0.6],
        [hx + 0.07, hy + 0.35, hz + spread * 1.5],
        0.036,
        0.03,
      ),
    ),
    limb([hx, hy, hz + 0.08], [hx + 0.03, hy + 0.08, hz + 0.24], 0.036, 0.03),
  ]
}

/** Metres from the middle of the seal, above the steps and towards the viewer, who looks at the back of the man. */
const man: readonly Shape[] = [
  // Head, bent forward between the arms, with short curls.
  egg([2.46, 1.98, 0.42], [0.21, 0.25, 0.22], 0.5),
  egg([2.53, 2.06, 0.46], [0.24, 0.22, 0.235], 0.5),
  limb([2.62, 1.9, 0.34], [2.88, 1.76, 0.14], 0.13, 0.2),
  // A wide back that becomes narrow at the waist.
  egg([2.98, 1.86, 0.04], [0.52, 0.42, 0.34], -0.85),
  limb([2.9, 1.95, 0.02], [3.42, 1.3, 0], 0.34, 0.24),
  limb([2.82, 1.6, 0.06], [3.4, 1.18, 0.04], 0.22, 0.2),
  limb([3.42, 1.3, 0], [3.84, 0.76, 0], 0.235, 0.28),
  // Shoulder blades, and the muscles on both sides of the spine.
  egg([2.98, 2.08, 0.26], [0.22, 0.17, 0.13], -0.9),
  egg([2.84, 1.68, 0.28], [0.22, 0.17, 0.13], -0.7),
  limb([3.1, 1.92, 0.27], [3.58, 1.3, 0.17], 0.11, 0.08),
  limb([2.98, 1.64, 0.26], [3.46, 1.14, 0.16], 0.11, 0.08),
  egg([3.92, 0.68, 0.14], [0.26, 0.29, 0.22]),
  egg([3.84, 0.6, -0.14], [0.25, 0.29, 0.22]),
  ...arm([2.98, 2.3, -0.06], [2.26, 3.34, 0.08], [1.68, 4.06, 0.26]),
  ...arm([2.8, 2.24, 0.02], [2.1, 2.86, 0.14], [1.48, 3.46, 0.34]),
  ...arm([2.62, 2.06, -0.04], [1.96, 2.46, 0], [1.38, 3, 0.18]),
  ...arm([2.52, 1.78, 0.04], [1.82, 1.98, 0.16], [1.18, 2.5, 0.34]),
  ...arm([2.76, 1.5, 0.08], [1.74, 1.48, 0.24], [0.93, 1.54, 0.4]),
  // The bent leg in front stands on the third step, and the long one behind on the lowest.
  ...bent([
    [3.72, 0.58, 0.14, 0.26],
    [3.25, 0.42, 0.18, 0.23],
    [2.88, 0.28, 0.2, 0.15],
    [3.16, -0.02, 0.19, 0.155],
    [3.56, -0.5, 0.16, 0.08],
  ]),
  limb([3.6, -0.57, 0.16], [3.24, -0.59, 0.18], 0.09, 0.065),
  ...bent([
    [3.98, 0.56, -0.16, 0.27],
    [4.12, 0.22, -0.15, 0.22],
    [4.2, -0.04, -0.14, 0.15],
    [4.36, -0.3, -0.16, 0.165],
    [4.72, -0.86, -0.16, 0.08],
  ]),
  limb([4.76, -0.9, -0.16], [4.42, -0.93, -0.12], 0.09, 0.065),
]
