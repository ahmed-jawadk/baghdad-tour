import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper } from '../kit/shaper.ts'
import { bronze, smooth, type Stuff } from '../kit/stuff.ts'
import { blockOf, placeStatue, roundOf, type ModelBuilder } from '../model.ts'

/** Mohammed Ghani Hikmat. Both figures are dark, with a little blue in the shade. */
const DARK: Stuff = { ...bronze, colour: rgb('#33363a') }
const GRANITE = smooth('#7d645c')
const STEP = smooth('#87827c')

/** Metres from the middle: she stands on the left, and his bench is on the right, on four steps. */
const HER = -3.7
const BENCH = { right: 1.7, long: 3.7, deep: 1.9, high: 0.78, slab: 0.42 } as const
const STEPS = { count: 4, high: 0.28, tread: 0.42, margin: 0.55 } as const
const RAISED = STEPS.count * STEPS.high

/** شهريار وشهرزاد: she tells her story, and the king listens. */
export const buildShahrazad: ModelBuilder = (site, parts) => {
  // Both stand along شارع أبي نواس. You see this side from the river, and she is in the north.
  const model = new Shaper(parts.main, site.x, site.y, (-109 * Math.PI) / 180)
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
  // Both are sculpted in the same directions as this model, so she already looks at him.
  placeStatue(model, parts, 'shahrazad', [HER, 0.3, 0.1], DARK)
  placeStatue(model, parts, 'shahryar', [BENCH.right, 0, RAISED + BENCH.high], DARK)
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
