import { RUSAFI_LETTERS } from '@/content/shop-signs.ts'
import { Facade } from '../kit/facade.ts'
import { bronze, smooth, stone, type Stuff } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, placeStatue, standOn, type ModelBuilder } from '../model.ts'
import { rgb } from '@/engine/city/build/mesh-writer.ts'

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
