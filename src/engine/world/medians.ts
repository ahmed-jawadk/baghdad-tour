import { longestWall } from '@/shared/outline.ts'
import type { Coordinates } from '@/shared/tile.ts'

/** A straight cut across a middle strip, from kerb to kerb. */
export interface StripCut {
  readonly ax: number
  readonly ay: number
  readonly bx: number
  readonly by: number
  readonly width: number
}

/**
 * Cuts a middle strip across its length, every `step` metres. The cuts are counted from the middle of the city, so the
 * two halves of a straight strip on both sides of a tile border continue the same row.
 */
export function cutsAcross(rings: readonly Coordinates[], step: number): StripCut[] {
  const { east, north } = longestWall(rings[0] ?? [])
  const corners = rings.map((ring) =>
    Array.from({ length: ring.length / 2 }, (_, i) => {
      const [x, y] = [ring[i * 2] ?? 0, ring[i * 2 + 1] ?? 0]
      return { along: x * east + y * north, aside: y * east - x * north }
    }),
  )
  const ends = (corners[0] ?? []).map(({ along }) => along)
  const cuts: StripCut[] = []
  const first = Math.ceil(Math.min(...ends) / step - 0.5)
  for (let i = first; (i + 0.5) * step < Math.max(...ends); i++) {
    const at = (i + 0.5) * step
    const hits = corners
      .flatMap((ring) =>
        ring.flatMap((a, k) => {
          const b = ring[(k + 1) % ring.length]
          if (!b || a.along > at === b.along > at) return []
          return [a.aside + ((b.aside - a.aside) * (at - a.along)) / (b.along - a.along)]
        }),
      )
      .sort((a, b) => a - b)
    for (let k = 0; k + 1 < hits.length; k += 2) {
      const [from = 0, to = 0] = [hits[k], hits[k + 1]]
      const place = (aside: number): [number, number] => [
        at * east - aside * north,
        at * north + aside * east,
      ]
      const [[ax, ay], [bx, by]] = [place(from), place(to)]
      cuts.push({ ax, ay, bx, by, width: to - from })
    }
  }
  return cuts
}
