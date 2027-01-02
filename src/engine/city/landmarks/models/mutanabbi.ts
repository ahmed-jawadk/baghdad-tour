import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper } from '../kit/shaper.ts'
import { bronze, smooth, type Stuff } from '../kit/stuff.ts'
import { blockOf, placeStatue, type ModelBuilder } from '../model.ts'

/** The sun stands behind him most of the day, so his bronze is a little lighter here than in the photos. */
const BROWN: Stuff = { ...bronze, colour: rgb('#786350') }
const BOOK: Stuff = { ...bronze, colour: rgb('#8b7763') }
const MARBLE = smooth('#dfdcd3')
const JOINT = smooth('#a9a59b')
const EDGE = smooth('#ece8df')
const PLATE = smooth('#6b5636')

/** Width, depth and height of the two marble steps, measured in photos against the poet, who is 3.1 m high. */
const STEPS = [
  [6.3, 4, 0.9],
  [5.2, 2.9, 0.48],
] as const
/** The slab on top of each step stands out a little. */
const SLAB = { out: 0.07, high: 0.07 } as const
/** He stands on the high end of his book. Metres from the middle of the base, and above the marble. */
const STAND = { right: -1.42, front: -0.38, up: 1.4 } as const

/** المتنبي by سعد الربيعي: the poet on an open book with his own verse, at the end of his street. */
export const buildMutanabbi: ModelBuilder = (site, parts) => {
  // He has his back to the river, and looks over the people who come down his street.
  const model = new Shaper(parts.main, site.x, site.y, (135 * Math.PI) / 180)
  let up = 0
  for (const [wide, deep, high] of STEPS) {
    const foot = up === 0 ? -0.3 : up
    const top = up + high - SLAB.high
    model.box([0, 0, foot], [wide, deep, top - foot], MARBLE)
    model.box([0, 0, top], [wide + SLAB.out * 2, deep + SLAB.out * 2, SLAB.high], EDGE, {
      floor: true,
    })
    addJoints(model.into(parts.near), [wide, deep], up, top)
    up += high
  }
  placeStatue(model, parts, 'mutanabbi-book', [0, 0, up], BOOK)
  const { right, front } = STAND
  model.box([right, front, up + STAND.up - 0.05], [1.3, 0.95, 0.09], PLATE)
  placeStatue(model, parts, 'mutanabbi', [right, front, up + STAND.up + 0.04], BROWN)
  const [[wide, deep, low]] = STEPS
  return [
    blockOf(model, [-wide / 2, -deep / 2, wide / 2, deep / 2], -0.5, low),
    blockOf(model, [-2.6, -1.45, 2.6, 1.45], low, up + 1),
    blockOf(model, [right - 1, front - 0.6, right + 0.8, front + 0.6], up + 1, up + 4.9),
  ]
}

/** The marble hangs in slabs as high as the whole step, with a thin line between two of them. */
function addJoints(
  near: Shaper,
  [wide, deep]: readonly [number, number],
  foot: number,
  top: number,
): void {
  const line = (size: number): number[] => {
    const slabs = Math.round(size / 0.95)
    return Array.from({ length: slabs - 1 }, (_, i) => (size * (i + 1)) / slabs - size / 2)
  }
  for (const side of [-1, 1]) {
    for (const right of line(wide))
      near.box([right, (side * deep) / 2, foot], [0.014, 0.008, top - foot], JOINT)
    for (const front of line(deep))
      near.box([(side * wide) / 2, front, foot], [0.008, 0.014, top - foot], JOINT)
  }
}
