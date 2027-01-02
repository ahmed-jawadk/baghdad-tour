import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper } from '../kit/shaper.ts'
import { bronze, stone, type Stuff } from '../kit/stuff.ts'
import { blockOf, placeStatue, type ModelBuilder } from '../model.ts'

const METAL: Stuff = { ...bronze, colour: rgb('#4a4a40') }
const PALE = stone('#d5c8ac', 0.5)

/**
 * Width and height of the blocks below him, measured in the photo of 2017. The marble and the basin of the 1950s are
 * gone. He is the scale: about 2.7 m from his feet to his cap.
 */
const BLOCKS = [
  [5.4, 1.35],
  [4.1, 1],
  [2.4, 0.7],
  [1.75, 1.75],
] as const
const PLATE = { wide: 1.35, high: 0.2 } as const
const HIGH = BLOCKS.reduce((sum, [, high]) => sum + high, 0)

/** عبد المحسن السعدون in a long coat and a سدارة, one hand on his chest and papers in the other. */
export const buildSadoun: ModelBuilder = (site, parts) => {
  // He looks along his street to ساحة النصر, in the north-west.
  const model = new Shaper(parts.main, site.x, site.y, (207 * Math.PI) / 180)
  let up = 0
  for (const [wide, high] of BLOCKS) {
    const foot = up === 0 ? -0.3 : up
    model.box([0, 0, foot], [wide, wide, up + high - foot], PALE)
    up += high
  }
  model.box([0, 0, HIGH], [PLATE.wide, PLATE.wide, PLATE.high], METAL)
  placeStatue(model, parts, 'sadoun', [0, 0, HIGH + PLATE.high], METAL)
  const block = (wide: number, foot: number, top: number) =>
    blockOf(model, [-wide / 2, -wide / 2, wide / 2, wide / 2], foot, top)
  return [
    block(BLOCKS[0][0], -0.5, BLOCKS[0][1]),
    block(BLOCKS[1][0], BLOCKS[0][1], HIGH),
    block(BLOCKS[3][0], HIGH, HIGH + 2.9),
  ]
}
