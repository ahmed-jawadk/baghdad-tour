/** The two poets of the old city, in bronze: Al-Mutanabbi on the bank of the Tigris and Al-Rusafi in his square. */
import { Shaper, type Local } from '../kit/shaper.ts'
import { bronze, stone, type Stuff } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'
import { bent, egg, limb, moved, robe, type Shape } from '../sculpt/shapes.ts'
import { skinOf } from '../sculpt/skin.ts'
import { rgb } from '@/engine/city/build/mesh-writer.ts'

const BROWN: Stuff = { ...bronze, colour: rgb('#4d4036') }
const PLINTH = stone('#cfc4ae', 0.6)

const FINE = { cell: 0.05, melt: 0.07 } as const
const COARSE = { cell: 0.11, melt: 0.09 } as const

/** Height of the bronze book below the feet of the poet: low at the ends, and a crest beside him like a wave. */
function crest(right: number): number {
  const wave = 1.15 * Math.exp(-(((right - 0.75) / 0.75) ** 2))
  return 1.45 + wave - 0.24 * Math.max(0, right - 1) ** 1.6 - 0.12 * Math.max(0, -1.6 - right)
}

/** The pages of the book lie above each other and follow the wave. */
const book: Shape = {
  low: [-3, 0, -1.6],
  high: [3.6, 2.9, 1.6],
  distance: (x, y, z) => {
    const top = Math.max(0.35, crest(x))
    const share = y / top
    const pages = 0.045 * Math.sin(share * Math.PI * 13) * Math.min(1, Math.max(0, share * 4))
    const side = Math.abs(z) - (1.5 - share * 0.45) - pages
    const ends = Math.max(-2.9 - x + share * 0.35, x - 3.5 + share * 0.3) - pages
    // Slanted sides make the numbers larger than real metres, so they are a little reduced.
    return Math.max((y - top) * 0.75, side * 0.9, ends * 0.9, -y)
  },
}

/** محمد غني حكمت: the poet lifts one hand to the sky and holds his cloak with the other. 1.75 m tall here. */
const mutanabbi: readonly Shape[] = [
  // He looks up. Turban, beard and nose.
  egg([0.05, 1.6, 0.04], [0.082, 0.112, 0.1], 0.25),
  egg([0.075, 1.67, -0.01], [0.115, 0.075, 0.125], 0.35),
  egg([0.01, 1.535, 0.1], [0.05, 0.065, 0.055], 0.5),
  limb([0.02, 1.62, 0.14], [0, 1.6, 0.15], 0.014, 0.018),
  limb([0.05, 1.52, 0.01], [0.03, 1.4, 0], 0.055, 0.07),
  ...bent([
    [-0.17, 1.38, 0, 0.075],
    [0.02, 1.38, 0, 0.09],
    [0.19, 1.36, 0, 0.075],
  ]),
  limb([0.02, 1.3, 0.03], [0.03, 0.98, 0.03], 0.14, 0.13),
  robe([0.03, 1, 0.03], [0.02, 0.1, 0.02], 0.145, 0.19, { count: 9, deep: 0.03 }),
  // The belt.
  limb([-0.08, 1.03, 0.1], [0.14, 1.03, 0.1], 0.045),
  // The raised arm, with a wide sleeve that has slipped down.
  ...bent([
    [-0.18, 1.38, 0.01, 0.08],
    [-0.31, 1.53, 0.03, 0.095],
    [-0.36, 1.62, 0.04, 0.05],
    [-0.35, 1.86, 0.06, 0.036],
    [-0.27, 1.95, 0.08, 0.024],
  ]),
  limb([-0.35, 1.86, 0.06], [-0.3, 1.83, 0.12], 0.02, 0.016),
  // The other hand holds the cloak in front of the chest.
  ...bent([
    [0.2, 1.36, 0.01, 0.08],
    [0.31, 1.13, 0.06, 0.085],
    [0.2, 1.14, 0.17, 0.05],
    [0.08, 1.24, 0.18, 0.04],
  ]),
  // The cloak falls from both shoulders and blows to one side.
  ...bent([
    [-0.2, 1.36, -0.04, 0.07],
    [-0.22, 0.95, -0.04, 0.07],
    [-0.24, 0.5, -0.02, 0.06],
    [-0.23, 0.14, 0, 0.05],
  ]),
  ...bent([
    [0.24, 1.2, -0.04, 0.08],
    [0.25, 0.85, -0.02, 0.09],
    [0.3, 0.55, 0.02, 0.08],
    [0.27, 0.42, 0.05, 0.05],
  ]),
  robe([0.02, 1.3, -0.1], [0.03, 0.18, -0.12], 0.17, 0.22, { count: 7, deep: 0.04 }),
]

export const buildMutanabbi: ModelBuilder = (site, { main, near, far, fine }) => {
  // He stands with his back to the river and looks at those who come down his street.
  const model = new Shaper(main, site.x, site.y, (135 * Math.PI) / 180)
  model.box([0.3, 0, -0.3], [7.6, 4, 0.5], PLINTH)
  const scale = 1.75
  const poet = moved(mutanabbi, [-1.35, 1.4, 0], scale)
  const ground: Local = [0, 0, 0.18]
  if (fine) {
    model.into(near).sculpture(skinOf(poet, FINE), ground, BROWN)
    model.into(near).sculpture(skinOf([book], { cell: 0.065, melt: 0 }), ground, BROWN)
  }
  model.into(far).sculpture(skinOf(poet, COARSE), ground, BROWN)
  model.into(far).sculpture(skinOf([book], { cell: 0.14, melt: 0 }), ground, BROWN)
  return [roundOf(model, [0.3, 0], 2.6, -0.5, 4)]
}

const GILDED: Stuff = { ...bronze, colour: rgb('#94723c') }
const WHITE = stone('#e3ddcf', 0.5)

/** إسماعيل فتاح الترك: the poet in a suit with waistcoat, one hand at his chest. 1.75 m tall here. */
const rusafi: readonly Shape[] = [
  egg([0, 1.6, 0.03], [0.09, 0.115, 0.1]),
  egg([0, 1.665, -0.01], [0.092, 0.07, 0.1]),
  limb([0, 1.62, 0.125], [0, 1.585, 0.14], 0.014, 0.02),
  limb([-0.035, 1.555, 0.12], [0.035, 1.555, 0.12], 0.014),
  limb([0, 1.5, 0], [0, 1.41, 0], 0.062, 0.075),
  ...bent([
    [-0.19, 1.37, 0, 0.075],
    [0, 1.39, 0, 0.09],
    [0.19, 1.37, 0, 0.075],
  ]),
  // Waistcoat, and the open jacket around it.
  limb([0, 1.27, 0.04], [0, 0.98, 0.05], 0.155, 0.16),
  ...bent([
    [-0.15, 1.33, 0.04, 0.09],
    [-0.17, 1.05, 0.05, 0.085],
    [-0.17, 0.76, 0.04, 0.075],
  ]),
  ...bent([
    [0.15, 1.33, 0.04, 0.09],
    [0.17, 1.05, 0.05, 0.085],
    [0.17, 0.76, 0.04, 0.075],
  ]),
  limb([0, 1.25, -0.06], [0, 0.76, -0.06], 0.16, 0.17),
  // Wide trousers.
  ...bent([
    [-0.09, 0.9, 0, 0.115],
    [-0.12, 0.48, 0.02, 0.095],
    [-0.14, 0.08, 0, 0.085],
  ]),
  ...bent([
    [0.09, 0.9, 0, 0.115],
    [0.12, 0.48, 0, 0.095],
    [0.14, 0.08, 0, 0.085],
  ]),
  limb([-0.14, 0.035, 0], [-0.17, 0.035, 0.16], 0.045, 0.04),
  limb([0.14, 0.035, 0], [0.18, 0.035, 0.15], 0.045, 0.04),
  // One arm hangs down, and the other hand lies on his chest.
  ...bent([
    [-0.22, 1.36, 0, 0.075],
    [-0.29, 1.07, 0, 0.062],
    [-0.28, 0.83, 0.05, 0.048],
    [-0.27, 0.74, 0.07, 0.042],
  ]),
  ...bent([
    [0.22, 1.36, 0, 0.075],
    [0.31, 1.1, 0.04, 0.066],
    [0.2, 1.17, 0.18, 0.05],
    [0.12, 1.21, 0.2, 0.042],
  ]),
]

export const buildRusafi: ModelBuilder = (site, { main, near, far, fine }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-0.8, -0.6], main)
  const { wide } = extentOf(model.localRing(ring))
  const [foot, high] = [wide / 2, 3.6]
  model.box([0, 0, -0.3], [wide, wide, 0.65], WHITE)
  model.box([0, 0, 0.35], [wide * 0.72, wide * 0.72, 0.4], WHITE)
  model.box([0, 0, 0.75], [2.4, 2.4, high - 1], WHITE, { top: [0.88, 0.88] })
  model.box([0, 0, high - 0.25], [2.4, 2.4, 0.25], WHITE, { floor: true })
  const poet = moved(rusafi, [0, 0, 0], 1.9)
  const stand: Local = [0, 0, high]
  if (fine) model.into(near).sculpture(skinOf(poet, FINE), stand, GILDED)
  model.into(far).sculpture(skinOf(poet, COARSE), stand, GILDED)
  return [
    blockOf(model, [-foot, -foot, foot, foot], -0.5, 0.8),
    blockOf(model, [-1.2, -1.2, 1.2, 1.2], 0.8, high + 3.3),
  ]
}
