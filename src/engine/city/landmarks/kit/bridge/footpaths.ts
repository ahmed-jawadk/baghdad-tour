import { LATTICES } from '@/engine/city/build/lattices.ts'
import { ROAD } from '@/engine/ride/ride-data.ts'
import type { Shaper } from '../shaper.ts'
import { smooth, type Stuff } from '../stuff.ts'
import { blockOf, type Solid } from '../../model.ts'
import type { BridgeDesign, Deck } from './design.ts'
import { stationsOf, type Track } from './track.ts'

const PAVING = smooth('#b9b1a2')
const KERBSTONE = smooth('#c6bfb1')

/** Metres above the road. A wheel climbs the kerb, as on every other pavement. */
const PATH = 0.22
const KERB = { from: 0.1, wide: 0.24 } as const
/** The railing, above the footpath. */
const RAIL = { top: 1.12, foot: 0.12, thick: 0.1, high: 0.09 } as const
const POST = { thick: 0.13, above: 0.06 } as const
/** One stone of a painted kerb. */
const STONE = 1
/** A railing is solid in pieces of this length, because the bridge rises. */
const PIECE = 24

/** Distances from the middle of the bridge. */
const edgesOf = (deck: Deck, wide: number) => ({
  kerb: deck.road + KERB.from,
  outer: deck.slab + wide,
  fence: deck.slab + wide - 0.1,
})

/** Footpaths on both sides with their kerb, the beam along the edge, and the rails. */
export function addFootpaths(track: Track, design: BridgeDesign, deck: Deck): void {
  const { trim, shade } = design.stuff
  const stations = stationsOf(0, track.long, 6)
  ;([-1, 1] as const).forEach((side, i) => {
    const { kerb, outer, fence } = edgesOf(deck, design.paths[i] ?? 0)
    const flat = (from: number, to: number, up: number, facing: 1 | -1, stuff = PAVING): void =>
      track.band(
        stations,
        () => [side * from, up],
        () => [side * to, up],
        [0, 0, facing],
        stuff,
      )
    const wall = (aside: number, low: number, top: number, out: 1 | -1, stuff = trim): void =>
      track.band(
        stations,
        () => [side * aside, low],
        () => [side * aside, top],
        [0, side * out, 0],
        stuff,
      )
    addKerb(track, design, side, kerb, stations)
    flat(kerb + KERB.wide, outer, PATH, 1)
    flat(deck.slab, outer, -0.12, -1, shade)
    wall(outer, -design.edge, PATH + 0.06, 1)
    wall(outer - 0.14, -design.edge, -0.12, -1, shade)
    flat(outer - 0.14, outer, -design.edge, -1, shade)
    for (const [up, high] of [
      [PATH + RAIL.top - RAIL.high, RAIL.high],
      [PATH + RAIL.foot, 0.05],
    ] as const) {
      const [inner, far] = [fence - RAIL.thick / 2, fence + RAIL.thick / 2]
      wall(far, up, up + high, 1)
      wall(inner, up, up + high, -1)
      flat(inner, far, up + high, 1, trim)
    }
  })
}

function addKerb(
  track: Track,
  { kerb: painted }: BridgeDesign,
  side: -1 | 1,
  from: number,
  stations: readonly number[],
): void {
  const stones = painted?.side === side ? painted.colours : null
  const pieces = stones ? stationsOf(0, track.long, STONE) : stations
  pieces.slice(1).forEach((end, i) => {
    const piece = [pieces[i] ?? 0, end]
    const stuff = stones?.[i % 2] ?? KERBSTONE
    track.band(
      piece,
      () => [side * from, 0],
      () => [side * from, PATH],
      [0, -side, 0],
      stuff,
    )
    track.band(
      piece,
      () => [side * from, PATH],
      () => [side * (from + KERB.wide), PATH],
      [0, 0, 1],
      stuff,
    )
  })
}

/** Posts between the rails. Only seen from close by. At both ends the rails go into a pillar. */
export function addPosts(track: Track, model: Shaper, design: BridgeDesign, deck: Deck): void {
  for (const along of stationsOf(0, track.long, design.ribs).slice(1, -1))
    ([-1, 1] as const).forEach((side, i) => {
      const { fence } = edgesOf(deck, design.paths[i] ?? 0)
      const { thick, above } = POST
      const foot = track.place(along, side * fence, PATH)
      model.box(foot, [thick, thick, RAIL.top + above], design.stuff.trim)
    })
}

/** The open pattern between the rails, as one sheet. The shader cuts the holes. */
export function addFence(track: Track, lattice: Shaper, design: BridgeDesign, deck: Deck): void {
  ;([-1, 1] as const).forEach((side, i) => {
    const { fence } = edgesOf(deck, design.paths[i] ?? 0)
    addSheet(track, lattice, {
      ...{ aside: side * fence, low: PATH + RAIL.foot + 0.04, top: PATH + RAIL.top - RAIL.high },
      ...{ stuff: design.stuff.fence, pattern: design.railing },
    })
  })
}

interface Sheet {
  readonly aside: number
  readonly low: number
  readonly top: number
  readonly stuff: Stuff
  readonly pattern: BridgeDesign['railing']
}

/** One side of a railing from end to end. */
export function addSheet(
  track: Track,
  lattice: Shaper,
  { aside, low, top, stuff, pattern }: Sheet,
): void {
  const kind = LATTICES.indexOf(pattern)
  const stations = stationsOf(0, track.long, 6)
  stations.slice(1).forEach((end, k) => {
    const start = stations[k] ?? 0
    const corners = (
      [
        [start, low],
        [end, low],
        [end, top],
        [start, top],
      ] as const
    ).map(([along, up]) =>
      lattice.corner(
        track.place(along, aside, up),
        [0, Math.sign(aside), 0],
        { ...stuff, detail: () => [along, up, kind, 0] },
        along,
        up,
        top,
      ),
    ) as [number, number, number, number]
    const [a, b, c, d] = aside > 0 ? corners : ([...corners].reverse() as typeof corners)
    lattice.triangle(a, b, c)
    lattice.triangle(a, c, d)
  })
}

/** What stops the motorcycle: the railings. */
export const railingSolids = (
  track: Track,
  model: Shaper,
  design: BridgeDesign,
  deck: Deck,
): Solid[] =>
  ([-1, 1] as const).flatMap((side, i) =>
    solidLine(track, model, side * edgesOf(deck, design.paths[i] ?? 0).fence, PATH + RAIL.top),
  )

/** A railing that nothing passes, in short pieces that follow the rise of the bridge. */
export function solidLine(track: Track, model: Shaper, aside: number, high: number): Solid[] {
  const pieces = stationsOf(0, track.long, PIECE)
  return pieces.slice(1).map((end, k) => {
    const [a, b] = [track.place(pieces[k] ?? 0, aside, 0), track.place(end, aside, 0)]
    const half = RAIL.thick / 2
    return {
      ring: model.worldRing([
        ...[a[0], a[1] + half, b[0], b[1] + half],
        ...[b[0], b[1] - half, a[0], a[1] - half],
      ]),
      foot: Math.min(a[2], b[2]) - 0.3,
      top: Math.max(a[2], b[2]) + high,
    }
  })
}

/** The footpaths as ground for the motorcycle. */
export const floorsOf = (track: Track, model: Shaper, design: BridgeDesign, deck: Deck): number[] =>
  ([-1, 1] as const).flatMap((side, i) => {
    const { kerb, outer } = edgesOf(deck, design.paths[i] ?? 0)
    return floorBetween(track, model, side * kerb, side * outer, PATH)
  })

/**
 * Ground between two lines along the bridge: pieces of road, as ride-data.ts describes them. `code` says what it is. Only
 * on firm ground can a ride begin with a click.
 */
export function floorBetween(
  track: Track,
  model: Shaper,
  from: number,
  to: number,
  up: number,
  code: number = ROAD.sloped,
): number[] {
  const stations = stationsOf(0, track.long, 6)
  return stations.slice(1).flatMap((end, k) => {
    const [a, b] = [stations[k] ?? 0, end].map((along) =>
      model.world(track.place(along, (from + to) / 2, up)),
    ) as [readonly [number, number, number], readonly [number, number, number]]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const way = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
    const half = Math.abs(to - from) / 2
    return [a[0], a[1], b[0], b[1], a[2], b[2], half, code, ...way, ...way]
  })
}

/** The pillars where a footpath ends. They also keep the motorcycle from riding off its end. */
export function addEndPillars(
  track: Track,
  model: Shaper,
  design: BridgeDesign,
  deck: Deck,
): Solid[] {
  const long = 1.1
  return [long / 2, track.long - long / 2].flatMap((along) =>
    ([-1, 1] as const).map((side, i) => {
      const { outer } = edgesOf(deck, design.paths[i] ?? 0)
      const [inner, wide] = [deck.slab + 0.05, outer + 0.15 - deck.slab - 0.05]
      const [right, front, up] = track.place(along, side * (inner + wide / 2), 0)
      const high = up + PATH + RAIL.top + 0.3
      model.box([right, front, -0.5], [long, wide, high + 0.5], design.stuff.pier)
      model.box([right, front, high], [long + 0.16, wide + 0.16, 0.14], design.stuff.pier, {
        floor: true,
      })
      return blockOf(
        model,
        [right - long / 2, front - wide / 2, right + long / 2, front + wide / 2],
        -0.5,
        high,
      )
    }),
  )
}
