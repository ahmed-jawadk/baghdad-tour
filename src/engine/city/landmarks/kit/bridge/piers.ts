import { RIVER } from '@/config/city.ts'
import type { Shaper } from '../shaper.ts'
import { smooth } from '../stuff.ts'
import { blockOf, type Solid } from '../../model.ts'
import type { BridgeDesign, Deck } from './design.ts'
import { depthAt } from './girders.ts'
import type { Track } from './track.ts'

const BEARING = smooth('#3d3a36')
/** Metres. The steel stands on small blocks, so that it can move when it gets hot. */
const SEAT = 0.32
/** How much wider the foot and the ledge on top are, and how high. */
const FOOT = { out: 0.38, above: 0.75, below: 2.5 } as const
const LEDGE = { out: 0.14, high: 0.4 } as const
const RINGS = { every: 1.7, out: 0.05, high: 0.14 } as const
/** Corners of a round end. */
const ROUND = 9

/** One round end of a long wall, seen from above, at its front or at its back. */
export const roundEnd = (
  [right, front]: readonly [number, number],
  half: number,
  wide: number,
  side: 1 | -1,
): number[] =>
  Array.from({ length: ROUND }, (_, i) => {
    const angle = (side > 0 ? Math.PI : 0) - (Math.PI * i) / (ROUND - 1)
    return [right + Math.cos(angle) * half, front + side * (wide - half) + Math.sin(angle) * half]
  }).flat()

/** A long wall with round ends, seen from above. */
const outline = (right: number, front: number, half: number, wide: number): number[] => [
  ...roundEnd([right, front], half, wide, 1),
  ...roundEnd([right, front], half, wide, -1),
]

/** One pier below every meeting of two spans, from the bed of the river to the steel. */
export function addPiers(track: Track, model: Shaper, design: BridgeDesign, deck: Deck): Solid[] {
  const { half, look } = design.pier
  const { pier: stuff } = design.stuff
  const wide = deck.slab + 1
  return deck.piers.map((along) => {
    const [right, front, road] = track.place(along, 0, 0)
    const top = road - depthAt(design, deck, track.long, along) - SEAT
    const ring = (out: number): number[][] => [outline(right, front, half + out, wide + out)]
    const water = RIVER.level
    model.prism(ring(FOOT.out), water - FOOT.below, water + FOOT.above, stuff, stuff)
    model.prism(ring(0), water + FOOT.above, top - LEDGE.high, stuff)
    model.plate(ring(LEDGE.out), top - LEDGE.high, stuff, true)
    model.prism(ring(LEDGE.out), top - LEDGE.high, top, stuff, stuff)
    if (look === 'rings')
      for (let up = water + FOOT.above + 1; up < top - LEDGE.high - 0.5; up += RINGS.every) {
        model.plate(ring(RINGS.out), up, stuff, true)
        model.prism(ring(RINGS.out), up, up + RINGS.high, stuff, stuff)
      }
    const girders = [-1, ...design.girder.inner, 1]
    for (const share of girders)
      model.box([right, front + share * (deck.slab - 0.2), top], [1.1, 0.8, SEAT + 0.05], BEARING)
    return blockOf(
      model,
      [right - half, front - wide, right + half, front + wide],
      water - FOOT.below,
      top,
    )
  })
}

/** The walls on both banks that the steel lies on. */
export function addAbutments(
  track: Track,
  model: Shaper,
  design: BridgeDesign,
  deck: Deck,
): Solid[] {
  const thick = 1.4
  const wide = deck.slab * 2 + design.paths[0] + design.paths[1]
  const aside = (design.paths[1] - design.paths[0]) / 2
  return [thick / 2, track.long - thick / 2].map((along) => {
    const [right, front, road] = track.place(along, aside, 0)
    const top = road - design.girder.end
    model.box([right, front, -0.5], [thick, wide, top + 0.5], design.stuff.pier)
    return blockOf(
      model,
      [right - thick / 2, front - wide / 2, right + thick / 2, front + wide / 2],
      -0.5,
      top,
    )
  })
}
