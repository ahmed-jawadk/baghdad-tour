/** The two poets of the old city, in bronze: Al-Mutanabbi on the bank of the Tigris and Al-Rusafi in his square. */
import { RUSAFI_LETTERS } from '@/content/shop-signs.ts'
import { Facade } from '../kit/facade.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { bronze, smooth, stone, type Stuff } from '../kit/stuff.ts'
import {
  blockOf,
  extentOf,
  outlineOf,
  placeStatue,
  roundOf,
  standOn,
  type ModelBuilder,
} from '../model.ts'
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

const RESTORED: Stuff = { ...bronze, colour: rgb('#40332a') }
const MARBLE = '#e6e1d6'
const WHITE = stone(MARBLE, 0.5)
const IRON = smooth('#4a4038')

/** Metres, measured in photos against the man, who is 3.3 m high. The corners of the plinth are cut off. */
const PILLAR = { wide: 2.9, deep: 2.5, high: 4.6, cut: 0.28 } as const
const WING = { out: 0.42, deep: 1.7, lower: 0.35, cut: 0.3 } as const
/** His name in metal letters: how high above the ground each line is, and how wide. */
const LINES = [
  [3.68, 2.3],
  [3.14, 2.1],
  [2.72, 2.1],
] as const

/** A rectangle without its corners, anticlockwise seen from above. */
const withoutCorners = (wide: number, deep: number, cut: number): number[] => {
  const [x, y] = [wide / 2, deep / 2]
  return [
    ...[-x + cut, y, x - cut, y, x, y - cut, x, -y + cut],
    ...[x - cut, -y, -x + cut, -y, -x, -y + cut, -x, y - cut],
  ]
}

/** معروف الرصافي by إسماعيل فتاح الترك, on his plinth of white marble. */
export const buildRusafi: ModelBuilder = (site, parts) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-0.8, -0.6], parts.main)
  const { wide } = extentOf(model.localRing(ring))
  const foot = wide / 2
  const { high } = PILLAR
  model.box([0, 0, -0.3], [wide, wide, 0.5], WHITE)
  model.box([0, 0, 0.2], [wide * 0.78, wide * 0.78, 0.2], WHITE)
  model.prism([withoutCorners(PILLAR.wide, PILLAR.deep, PILLAR.cut)], 0.4, high, WHITE, WHITE)
  model.prism(
    [withoutCorners(PILLAR.wide + WING.out * 2, WING.deep, WING.cut)],
    ...([0.4, high - WING.lower, WHITE, WHITE] as const),
  )
  // The iron plate that he stands on.
  model.box([0, 0, high], [1.9, 1.5, 0.07], IRON)
  placeStatue(model, parts, 'rusafi', [0, 0, high + 0.07], RESTORED)
  const front = PILLAR.deep / 2
  const wall = new Facade(model, [-PILLAR.wide / 2, front], [PILLAR.wide / 2, front])
  LINES.forEach(([up, long], i) =>
    wall.sign(parts.signs, {
      ...{ along: PILLAR.wide / 2, up, out: -0.03, wide: long },
      ...{ picture: RUSAFI_LETTERS + i, board: MARBLE, writing: '#6a5430' },
    }),
  )
  return [
    blockOf(model, [-foot, -foot, foot, foot], -0.5, 0.4),
    blockOf(model, [-1.87, -1.25, 1.87, 1.25], 0.4, high + 3.4),
  ]
}
