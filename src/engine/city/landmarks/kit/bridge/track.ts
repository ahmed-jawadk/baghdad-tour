import type { BridgeDeck } from '@/shared/landmarks.ts'
import { at } from '@/shared/outline.ts'
import type { Local, Shaper } from '../shaper.ts'
import type { Stuff } from '../stuff.ts'

/** Which way a surface looks: along the bridge, to its right-hand side and up. */
export type Facing = readonly [along: number, aside: number, up: number]

/**
 * The line that everything on a bridge follows. Places are metres along it, metres to its right-hand side and metres
 * above the road. The bridges over the Tigris are straight to within two degrees, so "aside" needs no turning.
 */
export class Track {
  readonly long: number
  private readonly model: Shaper
  private readonly stops: readonly { along: number; right: number; front: number; up: number }[]

  constructor(model: Shaper, { points, heights }: BridgeDeck) {
    this.model = model
    let along = 0
    const places = heights.map((up, i) => {
      const [right, front] = model.local(at(points, i * 2), at(points, i * 2 + 1))
      return { right, front, up }
    })
    this.stops = places.map((place, i) => {
      const last = places[i - 1]
      if (last) along += Math.hypot(place.right - last.right, place.front - last.front)
      return { ...place, along }
    })
    this.long = along
  }

  place(along: number, aside: number, up: number): Local {
    const last = this.stops.length - 2
    const found = this.stops.findIndex((stop) => stop.along > along) - 1
    const i = found < 0 ? (along <= 0 ? 0 : last) : found
    const [a, b] = [this.stops[i], this.stops[i + 1]]
    if (!a || !b) throw new Error('A bridge needs at least two places')
    const t = (along - a.along) / (b.along - a.along)
    return [
      a.right + (b.right - a.right) * t,
      a.front + (b.front - a.front) * t + aside,
      a.up + (b.up - a.up) * t + up,
    ]
  }

  /** A flat piece, turned so that its front looks the way that `facing` says. */
  face(corners: readonly Local[], facing: Facing, stuff: Stuff): void {
    const [a, b, c] = corners
    if (!a || !b || !c) return
    const [u, v] = [b, c].map((p) => p.map((n, axis) => n - (a[axis] ?? 0))) as [number[], number[]]
    // The same rule as in Shaper.face: right and front are swapped compared to the map.
    const looks = [0, 1, 2].reduce((sum, axis) => {
      const [p, q] = [(axis + 1) % 3, (axis + 2) % 3]
      const normal = (v[p] ?? 0) * (u[q] ?? 0) - (v[q] ?? 0) * (u[p] ?? 0)
      return sum + normal * (facing[axis] ?? 0)
    }, 0)
    this.model.face(looks >= 0 ? corners : [...corners].reverse(), stuff)
  }

  /** A long band between two edges. Each edge says how far aside and how high it is at a place along the bridge. */
  band(stations: readonly number[], from: Edge, to: Edge, facing: Facing, stuff: Stuff): void {
    stations.slice(1).forEach((end, i) => {
      const start = stations[i] ?? 0
      const [a, b, c, d] = [
        this.place(start, ...from(start)),
        this.place(end, ...from(end)),
        this.place(end, ...to(end)),
        this.place(start, ...to(start)),
      ]
      this.face([a, b, c, d], facing, stuff)
    })
  }
}

export type Edge = (along: number) => readonly [aside: number, up: number]

/** Places from one end to the other that are about `every` metres apart. */
export function stationsOf(from: number, to: number, every: number): number[] {
  const count = Math.max(1, Math.round((to - from) / every))
  return Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count)
}
