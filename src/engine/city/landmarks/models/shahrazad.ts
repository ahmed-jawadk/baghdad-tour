import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { bronze, smooth, type Stuff } from '../kit/stuff.ts'
import { blockOf, roundOf, type ModelBuilder } from '../model.ts'
import { bent, egg, limb, moved, robe, sheet, type Shape } from '../sculpt/shapes.ts'
import { skinOf } from '../sculpt/skin.ts'

/** Mohammed Ghani Hikmat. Both figures are dark, with a little blue in the shade. */
const DARK: Stuff = { ...bronze, colour: rgb('#3d4043') }
const GRANITE = smooth('#7d645c')
const STEP = smooth('#87827c')

/** Both are drawn as people of 1.75 m. She is 4.25 m high, and he is as large as she is. */
const SCALE = 4.25 / 1.75
const FINE = { cell: 0.042, melt: 0.05 } as const
const COARSE = { cell: 0.14, melt: 0.11 } as const

/** Metres from the middle: she stands on the left, and his bench is on the right, on four steps. */
const HER = -3.7
const BENCH = { right: 1.7, long: 3.7, deep: 1.9, high: 0.78, slab: 0.42 } as const
const STEPS = { count: 4, high: 0.28, tread: 0.42, margin: 0.55 } as const
const RAISED = STEPS.count * STEPS.high

/** شهريار وشهرزاد: she tells her story, and the king listens. */
export const buildShahrazad: ModelBuilder = (site, { main, near, far, fine }) => {
  // Both stand along شارع أبي نواس. You see this side from the river, and she is in the north.
  const model = new Shaper(main, site.x, site.y, (-109 * Math.PI) / 180)
  for (let i = 0; i < STEPS.count; i++) {
    const wider = (STEPS.count - 1 - i) * STEPS.tread + STEPS.margin
    const foot = i === 0 ? -0.3 : i * STEPS.high
    model.box(
      [BENCH.right, 0, foot],
      [BENCH.long + wider * 2, BENCH.deep + wider * 2, (i + 1) * STEPS.high - foot],
      STEP,
    )
  }
  addBench(model)
  model.box([HER, 0.3, -0.3], [1.7, 1.5, 0.4], STEP)
  // She looks at him, to the right.
  const her = model.at(HER, 0.3, Math.PI / 2)
  const queen = moved(shahrazad, [0, 0, 0], SCALE)
  const king = moved(shahryar, [0, 0, 0], SCALE)
  const ground: Local = [0, 0, 0.1]
  const seat: Local = [BENCH.right, 0, RAISED + BENCH.high]
  if (fine) {
    her.into(near).sculpture(skinOf(queen, FINE), ground, DARK)
    model.into(near).sculpture(skinOf(king, FINE), seat, DARK)
  }
  her.into(far).sculpture(skinOf(queen, COARSE), ground, DARK)
  model.into(far).sculpture(skinOf(king, COARSE), seat, DARK)
  const reach = (STEPS.count - 1) * STEPS.tread + STEPS.margin
  const [wide, deep] = [BENCH.long / 2 + reach, BENCH.deep / 2 + reach]
  return [
    roundOf(model, [HER, 0.3], 0.9, -0.5, 4.4),
    blockOf(model, [BENCH.right - wide, -deep, BENCH.right + wide, deep], -0.5, RAISED),
    blockOf(
      model,
      [BENCH.right - BENCH.long / 2, -BENCH.deep / 2, BENCH.right + BENCH.long / 2, BENCH.deep / 2],
      RAISED,
      RAISED + BENCH.high + 1.9,
    ),
  ]
}

/** A thick slab of red granite on four feet that become narrow towards the ground. */
function addBench(model: Shaper): void {
  const { right, long, deep, high, slab } = BENCH
  const leg = high - slab
  model.box([right, 0, RAISED + leg], [long, deep, slab], GRANITE, { floor: true })
  const [wide, thick] = [0.75, 0.6]
  for (const along of [-1, 1])
    for (const across of [-1, 1])
      model.box(
        [right + (along * (long - wide)) / 2, (across * (deep - thick)) / 2, RAISED],
        [wide * 0.62, thick * 0.7, leg],
        GRANITE,
        { top: [1 / 0.62, 1 / 0.7] },
      )
}

/** She stands upright in a long dress, one hand raised beside her head and the other held out to him. */
const shahrazad: readonly Shape[] = [
  egg([0, 1.58, 0.05], [0.085, 0.118, 0.1]),
  // Hair down to her neck, cut straight.
  egg([0, 1.62, -0.03], [0.115, 0.125, 0.125]),
  limb([-0.07, 1.56, -0.05], [-0.06, 1.44, -0.06], 0.05, 0.04),
  limb([0.07, 1.56, -0.05], [0.06, 1.44, -0.06], 0.05, 0.04),
  limb([0, 1.59, 0.14], [0, 1.555, 0.165], 0.012, 0.018),
  limb([0, 1.5, 0.01], [0, 1.38, 0], 0.048, 0.06),
  ...bent([
    [-0.17, 1.35, 0, 0.062],
    [0, 1.35, 0, 0.08],
    [0.17, 1.35, 0, 0.062],
  ]),
  limb([0, 1.27, 0.02], [0, 1.06, 0.01], 0.122, 0.096),
  egg([-0.065, 1.24, 0.1], [0.06, 0.065, 0.055]),
  egg([0.065, 1.24, 0.1], [0.06, 0.065, 0.055]),
  egg([0, 0.93, -0.01], [0.16, 0.18, 0.135]),
  // The cloth over her chest, from both shoulders to the belt.
  ...[-1, 1].flatMap((side) =>
    bent([
      [side * 0.13, 1.39, 0.03, 0.026],
      [side * 0.085, 1.27, 0.145, 0.026],
      [side * 0.01, 1.1, 0.115, 0.026],
    ]),
  ),
  ...bent([
    [-0.105, 1.07, 0, 0.03],
    [-0.06, 1.06, 0.085, 0.03],
    [0.06, 1.06, 0.085, 0.03],
    [0.105, 1.07, 0, 0.03],
  ]),
  // The dress: long smooth panels, and a wide hem that swings forward.
  robe([0, 0.96, 0], [0, 0.14, -0.02], 0.165, 0.175, { count: 6, deep: 0.026 }),
  limb([-0.07, 0.86, 0.06], [-0.08, 0.4, 0.07], 0.09, 0.07),
  limb([0.07, 0.86, 0.05], [0.09, 0.4, 0.05], 0.09, 0.07),
  robe([0, 0.3, 0], [0, 0.03, 0.02], 0.15, 0.2, { count: 6, deep: 0.03 }),
  limb([0.03, 0.06, 0.12], [0.05, 0.03, 0.26], 0.05, 0.025),
  // A thin veil falls from her shoulders to the ground.
  ...bent([
    [0, 1.34, -0.07, 0.05],
    [0, 0.98, -0.1, 0.06],
    [0, 0.5, -0.13, 0.08],
    [0, 0.1, -0.19, 0.1],
  ]),
  // The raised arm.
  ...bent([
    [-0.18, 1.36, -0.01, 0.06],
    [-0.31, 1.36, -0.09, 0.052],
    [-0.27, 1.6, 0.05, 0.036],
    [-0.25, 1.67, 0.08, 0.034],
  ]),
  ...[-0.03, -0.01, 0.01, 0.03].map((spread) =>
    limb([-0.25, 1.69, 0.08 + spread], [-0.24, 1.79, 0.1 + spread * 2.4], 0.015, 0.011),
  ),
  // The open hand.
  ...bent([
    [0.18, 1.35, 0, 0.06],
    [0.24, 1.09, 0.13, 0.05],
    [0.2, 1.24, 0.35, 0.034],
    [0.19, 1.27, 0.41, 0.034],
  ]),
  ...[-0.03, -0.01, 0.01, 0.03].map((spread) =>
    limb([0.19 + spread, 1.28, 0.43], [0.19 + spread * 2, 1.31, 0.53], 0.015, 0.011),
  ),
]

/** He lies on his bench and leans on a cushion. Zero is the top of the bench, and he looks to her, on the left. */
const shahryar: readonly Shape[] = [
  // His face, with a straight nose.
  egg([0.275, 0.705, 0.055], [0.09, 0.12, 0.092]),
  limb([0.208, 0.735, 0.117], [0.187, 0.69, 0.139], 0.014, 0.021),
  limb([0.212, 0.65, 0.095], [0.255, 0.645, 0.13], 0.014),
  // Hair like a cap that covers his ears.
  egg([0.325, 0.785, 0], [0.13, 0.095, 0.135], 0.15),
  egg([0.385, 0.7, -0.03], [0.075, 0.11, 0.11]),
  limb([0.365, 0.76, 0.085], [0.375, 0.67, 0.075], 0.05, 0.042),
  limb([0.275, 0.76, -0.085], [0.3, 0.67, -0.09], 0.05, 0.042),
  limb([0.32, 0.61, 0.01], [0.32, 0.56, 0], 0.056, 0.066),
  // The collar stands around his neck.
  ...bent([
    [0.27, 0.57, -0.05, 0.03],
    [0.265, 0.55, 0.05, 0.03],
    [0.35, 0.57, 0.08, 0.03],
  ]),
  // Chest and belly in a jacket, leaning back to the right. Its two edges run down the middle.
  ...bent([
    [0.19, 0.5, -0.13, 0.085],
    [0.32, 0.505, -0.01, 0.1],
    [0.45, 0.48, 0.11, 0.085],
  ]),
  limb([0.3, 0.42, 0], [0.17, 0.19, 0], 0.148, 0.15),
  ...bent([
    [0.25, 0.54, 0.035, 0.024],
    [0.145, 0.42, 0.06, 0.026],
    [0.02, 0.24, 0.05, 0.026],
  ]),
  ...bent([
    [0.3, 0.54, 0.085, 0.024],
    [0.24, 0.42, 0.15, 0.026],
    [0.14, 0.22, 0.17, 0.026],
  ]),
  // His long tunic lies over both legs, from the belt almost to the knees.
  egg([0.1, 0.15, 0.02], [0.19, 0.14, 0.19]),
  sheet([0.13, 0.2, 0.03], [-0.2, 0.395, -0.07], [-0.1, 0.15, 0.33], 0.085),
  sheet([0.13, 0.12, 0.02], [-0.16, 0.3, -0.07], [-0.08, 0.1, 0.31], 0.09),
  limb([0.2, 0.06, -0.14], [0.46, 0.05, -0.06], 0.07, 0.06),
  // One foot is on the bench, and a hand lies on that knee. The wide trousers end in a cuff.
  ...bent([
    [0.02, 0.15, -0.1, 0.095],
    [-0.28, 0.46, -0.06, 0.08],
    [-0.36, 0.3, -0.03, 0.08],
    [-0.47, 0.12, 0, 0.086],
  ]),
  limb([-0.48, 0.045, 0], [-0.67, 0.035, 0.05], 0.048, 0.03),
  ...bent([
    [0.17, 0.48, -0.15, 0.078],
    [-0.02, 0.4, -0.2, 0.08],
  ]),
  ...bent([
    [-0.02, 0.4, -0.2, 0.042],
    [-0.22, 0.54, -0.09, 0.034],
    [-0.31, 0.55, -0.05, 0.034],
    [-0.37, 0.5, -0.02, 0.022],
  ]),
  // The other leg hangs over the edge, down to the step.
  ...bent([
    [0.08, 0.12, 0.14, 0.095],
    [-0.16, 0.11, 0.4, 0.084],
    [-0.21, -0.08, 0.44, 0.082],
    [-0.27, -0.22, 0.46, 0.088],
  ]),
  limb([-0.28, -0.29, 0.47], [-0.39, -0.3, 0.61], 0.043, 0.03),
  // The cushion, and the arm on it with its wide sleeve.
  limb([0.6, 0.1, -0.16], [0.6, 0.1, 0.24], 0.1),
  ...bent([
    [0.47, 0.46, 0.12, 0.074],
    [0.59, 0.27, 0.16, 0.074],
  ]),
  ...bent([
    [0.59, 0.27, 0.16, 0.046],
    [0.47, 0.22, 0.28, 0.038],
    [0.42, 0.17, 0.34, 0.036],
  ]),
  ...[-0.03, 0, 0.03].map((spread) =>
    limb([0.41 + spread, 0.16, 0.35], [0.39 + spread, 0.07, 0.36], 0.016, 0.012),
  ),
]
