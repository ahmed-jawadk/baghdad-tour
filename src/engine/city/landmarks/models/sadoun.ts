import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { bronze, stone, type Stuff } from '../kit/stuff.ts'
import { blockOf, type ModelBuilder } from '../model.ts'
import { bent, board, egg, limb, moved, type Shape } from '../sculpt/shapes.ts'
import { skinOf } from '../sculpt/skin.ts'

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
const SCALE = 1.46
const HIGH = BLOCKS.reduce((sum, [, high]) => sum + high, 0)

/** عبد المحسن السعدون in a long coat and a سدارة, one hand on his lapel and a book in the other. */
export const buildSadoun: ModelBuilder = (site, { main, near, far, fine }) => {
  // He looks along his street to ساحة النصر, in the north-west.
  const model = new Shaper(main, site.x, site.y, (207 * Math.PI) / 180)
  let up = 0
  for (const [wide, high] of BLOCKS) {
    const foot = up === 0 ? -0.3 : up
    model.box([0, 0, foot], [wide, wide, up + high - foot], PALE)
    up += high
  }
  model.box([0, 0, HIGH], [PLATE.wide, PLATE.wide, PLATE.high], METAL)
  const figure = moved(sadoun, [0, 0, 0], SCALE)
  const stand: Local = [0, 0, HIGH + PLATE.high]
  if (fine) model.into(near).sculpture(skinOf(figure, { cell: 0.042, melt: 0.055 }), stand, METAL)
  model.into(far).sculpture(skinOf(figure, { cell: 0.085, melt: 0.08 }), stand, METAL)
  const block = (wide: number, foot: number, top: number) =>
    blockOf(model, [-wide / 2, -wide / 2, wide / 2, wide / 2], foot, top)
  return [
    block(BLOCKS[0][0], -0.5, BLOCKS[0][1]),
    block(BLOCKS[1][0], BLOCKS[0][1], HIGH),
    block(BLOCKS[3][0], HIGH, HIGH + 2.9),
  ]
}

/** Metres for a man of 1.75 m, without his cap. */
const sadoun: readonly Shape[] = [
  egg([0, 1.62, 0.03], [0.085, 0.115, 0.1]),
  // The سدارة: a folded cap, higher in the middle and pointed at both ends.
  limb([0, 1.74, -0.08], [0, 1.76, 0.1], 0.07, 0.055),
  limb([0, 1.8, -0.06], [0, 1.83, 0.07], 0.04, 0.03),
  limb([0, 1.63, 0.125], [0, 1.595, 0.145], 0.014, 0.02),
  limb([-0.035, 1.56, 0.12], [0.035, 1.56, 0.12], 0.014),
  limb([0, 1.52, 0], [0, 1.42, 0], 0.06, 0.075),
  ...bent([
    [-0.2, 1.38, 0, 0.075],
    [0, 1.4, 0, 0.09],
    [0.2, 1.38, 0, 0.075],
  ]),
  limb([0, 1.27, 0.03], [0, 0.95, 0.03], 0.155, 0.145),
  // The long coat, open in front, wider towards its hem.
  ...bent([
    [-0.15, 1.34, 0.05, 0.085],
    [-0.17, 1.02, 0.05, 0.08],
    [-0.2, 0.6, 0.03, 0.075],
  ]),
  ...bent([
    [0.15, 1.34, 0.05, 0.085],
    [0.17, 1.02, 0.05, 0.08],
    [0.2, 0.6, 0.03, 0.075],
  ]),
  limb([0, 1.3, -0.06], [0, 0.98, -0.05], 0.16, 0.15),
  ...bent([
    [-0.08, 0.98, -0.09, 0.11],
    [-0.11, 0.6, -0.11, 0.09],
  ]),
  ...bent([
    [0.08, 0.98, -0.09, 0.11],
    [0.11, 0.6, -0.11, 0.09],
  ]),
  // Legs.
  ...bent([
    [-0.085, 0.9, 0.01, 0.105],
    [-0.12, 0.48, 0.03, 0.08],
    [-0.14, 0.08, 0, 0.066],
  ]),
  ...bent([
    [0.085, 0.9, 0.01, 0.105],
    [0.12, 0.48, 0.02, 0.08],
    [0.14, 0.08, 0, 0.066],
  ]),
  limb([-0.14, 0.04, 0], [-0.18, 0.035, 0.16], 0.045, 0.036),
  limb([0.14, 0.04, 0], [0.18, 0.035, 0.15], 0.045, 0.036),
  // One hand holds the lapel, and the other a book at his hip.
  ...bent([
    [-0.22, 1.37, 0, 0.074],
    [-0.33, 1.12, 0.03, 0.062],
    [-0.14, 1.22, 0.17, 0.048],
    [-0.06, 1.29, 0.19, 0.04],
  ]),
  ...bent([
    [0.22, 1.37, 0, 0.074],
    [0.38, 1.14, 0, 0.062],
    [0.28, 0.99, 0.15, 0.048],
    [0.22, 0.95, 0.19, 0.04],
  ]),
  board([0.19, 1.02, 0.2], [0.1, 0.13, 0.03], 0.012, 0.12),
]
