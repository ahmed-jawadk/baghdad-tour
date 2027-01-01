/** The part of a bridge that has its own model: where its deck runs, and how it rises to the middle of the river. */
import type { RaisedLine } from './elevation.ts'

/** Metres between two places where the deck is measured. */
const STEP = 6

interface Place {
  readonly x: number
  readonly y: number
  readonly height: number
  /** Metres from the start of the line. */
  readonly along: number
}

function placesOf({ points, heights }: RaisedLine): Place[] {
  let along = 0
  return heights.map((height, i) => {
    const [x = 0, y = 0] = points.slice(i * 2, i * 2 + 2)
    if (i > 0) along += Math.hypot(x - (points[i * 2 - 2] ?? 0), y - (points[i * 2 - 1] ?? 0))
    return { x, y, height, along }
  })
}

const between = (a: Place, b: Place, t: number): Place => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  height: a.height + (b.height - a.height) * t,
  along: a.along + (b.along - a.along) * t,
})

/** One line from pieces of road that follow each other. */
export function joinLines(lines: readonly RaisedLine[]): RaisedLine {
  const points: number[] = []
  const heights: number[] = []
  for (const line of lines) {
    const [x = 0, y = 0] = line.points
    const gap =
      points.length > 0 ? Math.hypot(x - (points.at(-2) ?? 0), y - (points.at(-1) ?? 0)) : 0
    if (gap > 0.1) throw new Error(`The pieces of a bridge don't touch at ${x}, ${y}`)
    const skip = points.length > 0 ? 1 : 0
    points.push(...line.points.slice(skip * 2))
    heights.push(...line.heights.slice(skip))
  }
  return { points, heights }
}

/** The place on a line that is closest to a point. */
function closest(places: readonly Place[], x: number, y: number): Place & { away: number } {
  let best: (Place & { away: number }) | null = null
  places.slice(1).forEach((b, i) => {
    const a = places[i] ?? b
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const t = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)
    const place = between(a, b, Math.max(0, Math.min(1, t)))
    const away = Math.hypot(place.x - x, place.y - y)
    if (!best || away < best.away) best = { ...place, away }
  })
  if (!best) throw new Error('A bridge needs a line with two points')
  return best
}

function placeAt(places: readonly Place[], along: number): Place {
  const after = places.findIndex((p) => p.along >= along)
  const [a, b] = [places[after - 1], places[after]]
  if (!b) throw new Error(`The bridge ends before ${along} m`)
  return a ? between(a, b, (along - a.along) / (b.along - a.along || 1)) : b
}

export interface Span {
  /** Metres from the start of the road to the first abutment, and from there to the second one. */
  readonly from: number
  readonly long: number
}

/**
 * Lets a road rise to the middle of the bridge and come down again, without an edge anywhere. `guide` is the line that
 * `from` is counted on, so that both directions of a street rise together.
 */
export function withRise(
  line: RaisedLine,
  guide: RaisedLine,
  { from, long }: Span,
  rise: number,
): RaisedLine {
  const ruler = placesOf(guide)
  const extra = ({ x, y }: Place): number => {
    const share = (closest(ruler, x, y).along - from) / long
    return share <= 0 || share >= 1 ? 0 : (rise * (1 - Math.cos(share * 2 * Math.PI))) / 2
  }
  const places = placesOf(line)
  const risen = places.flatMap((b, i) => {
    const a = places[i - 1]
    if (!a) return [{ ...b, height: b.height + extra(b) }]
    const count = Math.max(1, Math.ceil((b.along - a.along) / STEP))
    return Array.from({ length: count }, (_, k) => between(a, b, (k + 1) / count)).flatMap(
      (place, k) => {
        const more = extra(place)
        return more > 0 || k === count - 1 ? [{ ...place, height: place.height + more }] : []
      },
    )
  })
  return { points: risen.flatMap(({ x, y }) => [x, y]), heights: risen.map((p) => p.height) }
}

/** The middle of the deck from abutment to abutment, and half of the width that its roads need. */
export function measureDeck(
  lines: readonly RaisedLine[],
  { from, long }: Span,
  roadWidth: number,
): { points: number[]; heights: number[]; half: number } {
  const [first = [], ...others] = lines.map(placesOf)
  const count = Math.ceil(long / STEP)
  const points: number[] = []
  const heights: number[] = []
  let half = 0
  for (let i = 0; i <= count; i++) {
    const own = placeAt(first, from + (long * i) / count)
    const far = others
      .map((other) => closest(other, own.x, own.y))
      .sort((a, b) => b.away - a.away)[0]
    points.push((own.x + (far ?? own).x) / 2, (own.y + (far ?? own).y) / 2)
    heights.push(own.height)
    half = Math.max(half, (far?.away ?? 0) / 2 + roadWidth / 2)
  }
  return { points, heights, half }
}

/** An outline needs fewer corners than the deck has places, because the bridges are almost straight. */
const CORNER_EVERY = 5

/** The ground of a deck as an outline, `beside` metres wider than its roads. */
export function outlineOfDeck(points: readonly number[], half: number, beside: number): number[] {
  const last = points.length / 2 - 1
  const corners = Array.from({ length: Math.ceil(last / CORNER_EVERY) }, (_, k) => k * CORNER_EVERY)
  const at = (i: number): [number, number] => [points[i * 2] ?? 0, points[i * 2 + 1] ?? 0]
  const sides = [...corners, last].map((i) => {
    const [x, y] = at(i)
    const [ax, ay] = at(Math.max(0, i - 1))
    const [bx, by] = at(Math.min(last, i + 1))
    const out = (half + beside) / Math.hypot(bx - ax, by - ay)
    const [dx, dy] = [(ay - by) * out, (bx - ax) * out]
    return { left: [x + dx, y + dy], right: [x - dx, y - dy] }
  })
  return [...sides.map(({ left }) => left), ...sides.map(({ right }) => right).reverse()].flat()
}
