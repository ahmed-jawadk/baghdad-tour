import type { ElevationRoad, RaisedLine } from './elevation.ts'

/** Metres. Heights are averaged over about twice this distance in both directions. */
const ROUNDNESS = 5
const REACH = ROUNDNESS * 3
/** Metres between two places where the height is calculated. */
const PIECE = 2
/** Metres. Points that change the shape of a slope by less are left out. */
const EXACT = 0.005
const FLAT = 0.05

/** The way from one spot to the next, with its direction as a line of length 1. */
interface Link {
  readonly to: Spot
  readonly metres: number
  readonly east: number
  readonly north: number
}

/** One place on a road. Roads that meet share it. */
interface Spot {
  readonly height: number
  readonly links: Link[]
}

/** A place on one road: the shared spot, and where it lies. */
interface Stop {
  readonly spot: Spot
  readonly x: number
  readonly y: number
  /** A point of the original road, which must stay. */
  readonly corner: boolean
}

/**
 * Turns the sharp edges at both ends of a ramp into curves, as on a real road.
 *
 * Every height becomes the average of the road on both sides of it, measured along the road and not through the air.
 * All roads are connected here, so they still agree about the height of every junction. Stairs keep their edges.
 */
export function roundSlopes(
  roads: readonly ElevationRoad[],
  raised: ReadonlyMap<string, RaisedLine>,
): Map<string, RaisedLine> {
  const users = new Map<string, ElevationRoad[]>()
  for (const road of roads)
    for (const ref of new Set(road.refs)) users.set(ref, [...(users.get(ref) ?? []), road])

  const shared = new Map<string, Spot>()
  const stopsOf = new Map<ElevationRoad, Stop[]>()
  const add = (road: ElevationRoad): void => {
    if (!stopsOf.has(road)) stopsOf.set(road, divide(road, raised.get(road.id), shared))
  }
  for (const road of roads) if (raised.has(road.id)) add(road)
  // A ramp also bends the street in front of it a little, so its neighbours are needed too.
  for (const road of stopsOf.keys())
    for (const ref of road.refs)
      if (shared.has(ref) && isNearSlope(shared.get(ref) as Spot))
        for (const next of users.get(ref) ?? []) add(next)

  const rounded = new Map<Spot, number>()
  const heightOf = (spot: Spot): number => {
    let height = rounded.get(spot)
    if (height === undefined) rounded.set(spot, (height = averageAround(spot)))
    return height
  }
  const result = new Map<string, RaisedLine>()
  for (const [road, stops] of stopsOf) {
    const heights = road.stairs ? stretched(stops, heightOf) : stops.map((s) => heightOf(s.spot))
    if (heights.some((h) => Math.abs(h) >= FLAT)) result.set(road.id, simplify(stops, heights))
  }
  return result
}

/** Cuts a road into short pieces and connects them. */
function divide(
  road: ElevationRoad,
  line: RaisedLine | undefined,
  shared: Map<string, Spot>,
): Stop[] {
  const points = line?.points ?? road.points
  const stops: Stop[] = []
  const push = (x: number, y: number, height: number, ref: string | null): void => {
    let spot = ref === null ? undefined : shared.get(ref)
    if (!spot) {
      spot = { height, links: [] }
      if (ref !== null) shared.set(ref, spot)
    }
    const last = stops.at(-1)
    if (last && last.spot !== spot) {
      const metres = Math.hypot(x - last.x, y - last.y)
      const [east, north] = [(x - last.x) / (metres || 1), (y - last.y) / (metres || 1)]
      last.spot.links.push({ to: spot, metres, east, north })
      spot.links.push({ to: last.spot, metres, east: -east, north: -north })
    }
    stops.push({ spot, x, y, corner: ref !== null })
  }
  let corner = 0
  for (let i = 0; i * 2 < points.length; i++) {
    const [x = 0, y = 0] = points.slice(i * 2, i * 2 + 2)
    const height = line?.heights[i] ?? 0
    if (i > 0) {
      const [px = 0, py = 0] = points.slice(i * 2 - 2, i * 2)
      const before = line?.heights[i - 1] ?? 0
      const parts = Math.ceil(Math.hypot(x - px, y - py) / PIECE)
      for (let p = 1; p < parts; p++) {
        const t = p / parts
        push(px + (x - px) * t, py + (y - py) * t, before + (height - before) * t, null)
      }
    }
    // Calculated points can differ from the original ones in the last digit.
    const away = Math.hypot(
      (road.points[corner * 2] ?? Infinity) - x,
      (road.points[corner * 2 + 1] ?? Infinity) - y,
    )
    const isCorner = away < 1e-6
    push(x, y, height, isCorner ? (road.refs[corner++] ?? null) : null)
  }
  if (corner !== road.refs.length) throw new Error(`Lost a junction of road ${road.id}`)
  return stops
}

/** Everything within REACH, with its distance along the roads. */
function around(start: Spot): Map<Spot, number> {
  const found = new Map([[start, 0]])
  const queue = [start]
  for (let spot = queue.shift(); spot; spot = queue.shift()) {
    const distance = found.get(spot) ?? 0
    for (const { to, metres } of spot.links) {
      const total = distance + metres
      if (total > REACH || total >= (found.get(to) ?? Infinity)) continue
      found.set(to, total)
      queue.push(to)
    }
  }
  return found
}

const isNearSlope = (spot: Spot): boolean =>
  [...around(spot).keys()].some(({ height }) => Math.abs(height) > 0.01)

/** 1 when two ways lead in the same direction and −1 when they are opposite. */
const together = (a: Link, b: Link): number => a.east * b.east + a.north * b.north

/**
 * Both sides of a spot count the same, no matter how many roads come from each. Where two low ramps join a higher one,
 * they would otherwise pull the junction down and make a dent.
 */
function averageAround(spot: Spot): number {
  const { links, height } = spot
  if (links.length < 2) return height
  // The two ways that are most opposite are the road. All others join one of its sides.
  let [first, second] = [links[0] as Link, links[1] as Link]
  for (const a of links)
    for (const b of links) if (together(a, b) < together(first, second)) [first, second] = [a, b]
  const sides: [Link[], Link[]] = [[], []]
  for (const link of links)
    sides[together(link, first) >= together(link, second) ? 0 : 1].push(link)
  const [one, other] = sides.map((side) => {
    const sum = { height: 0, weight: 0 }
    for (const link of side) walk(spot, link, 0, 1 / side.length, sum)
    return sum.weight > 0 ? sum.height / sum.weight : height
  }) as [number, number]
  return (one + other) / 2
}

/** Follows a road away from a spot and collects its heights, less and less the further it goes. */
function walk(
  from: Spot,
  link: Link,
  distance: number,
  share: number,
  sum: { height: number; weight: number },
): void {
  const { to, metres } = link
  const middle = distance + metres / 2
  const weight = share * metres * Math.exp(-(middle ** 2) / (2 * ROUNDNESS ** 2))
  sum.height += ((from.height + to.height) / 2) * weight
  sum.weight += weight
  const end = distance + metres
  if (end >= REACH || share < 0.02) return
  const back = to.links.find((next) => next.to === from)
  const ahead = to.links.filter((next) => next !== back)
  if (ahead.length === 0) {
    // A road that ends here goes on at the same height, so its end doesn't count less than the other side.
    const rest = share * ROUNDNESS * Math.exp(-(end ** 2) / (2 * ROUNDNESS ** 2))
    sum.height += to.height * rest
    sum.weight += rest
    return
  }
  // Go on mostly straight ahead. A road that comes from the same side is not the way on.
  const shares = ahead.map((next) => Math.max(0.02, together(next, link)) ** 2)
  const total = shares.reduce((all, one) => all + one, 0)
  ahead.forEach((next, i) => walk(to, next, end, (share * (shares[i] ?? 0)) / total, sum))
}

/** Stairs only follow the new height of their two ends. */
function stretched(stops: readonly Stop[], heightOf: (spot: Spot) => number): number[] {
  const [first, last] = [stops[0], stops.at(-1)]
  if (!first || !last) return []
  const [start, end] = [first, last].map(({ spot }) => heightOf(spot) - spot.height) as [
    number,
    number,
  ]
  return stops.map(({ spot }, i) => {
    const t = i / Math.max(1, stops.length - 1)
    return spot.height + start * (1 - t) + end * t
  })
}

/** Keeps all corners of the road, and between them only the points that shape the slope. */
function simplify(stops: readonly Stop[], heights: readonly number[]): RaisedLine {
  const along = [0]
  for (let i = 1; i < stops.length; i++) {
    const [a, b] = [stops[i - 1] as Stop, stops[i] as Stop]
    along.push((along[i - 1] ?? 0) + Math.hypot(b.x - a.x, b.y - a.y))
  }
  const keep = new Set(stops.flatMap(({ corner }, i) => (corner ? [i] : [])))
  keep.add(0).add(stops.length - 1)
  const between = (from: number, to: number): void => {
    let [worst, at] = [EXACT, -1]
    const [low = 0, high = 0, start = 0, end = 0] = [
      heights[from],
      heights[to],
      along[from],
      along[to],
    ]
    for (let i = from + 1; i < to; i++) {
      const line = low + ((high - low) * ((along[i] ?? 0) - start)) / (end - start || 1)
      const off = Math.abs((heights[i] ?? 0) - line)
      if (off > worst) [worst, at] = [off, i]
    }
    if (at < 0) return
    keep.add(at)
    between(from, at)
    between(at, to)
  }
  const corners = [...keep].sort((a, b) => a - b)
  corners.slice(1).forEach((to, i) => between(corners[i] as number, to))
  const kept = [...keep].sort((a, b) => a - b)
  return {
    points: kept.flatMap((i) => [stops[i]?.x ?? 0, stops[i]?.y ?? 0]),
    heights: kept.map((i) => heights[i] ?? 0),
  }
}
