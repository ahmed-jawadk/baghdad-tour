import polygonClipping, { type MultiPolygon, type Polygon } from 'polygon-clipping'
import { outlineOfDeck } from './deck.ts'
import { insideShape } from '../../src/engine/world/geometry.ts'
import type { BuildingPart, Coordinates } from '../../src/shared/tile.ts'

/** Metres between the road and what spans it. The red double-decker is 4.2 m high. */
const CLEAR = 4.6
/** A beam thinner than this would look like paper, so the way is open to the sky instead. */
const THINNEST_BEAM = 0.4
/** A building this little above the road is a kerb or a platform, and not in the way. */
const STEP = 0.3
/** Square metres. Smaller pieces are only left over from cutting. */
const CRUMB = 0.4
/** Metres between two places where the height of the road is read. */
const PIECE = 0.5

/** The room that a road needs on its way through a building. */
export interface Corridor {
  readonly shape: Polygon
  /** The middle of the road, with its height at every point. */
  readonly points: Coordinates
  readonly heights: readonly number[] | null
}

/** The lowest and the highest place of a road inside a building, or null when it only touches it. */
function heightsInside(
  { points, heights }: Corridor,
  rings: readonly Coordinates[],
): readonly [number, number] | null {
  let [low, high] = [Infinity, -Infinity]
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i, i + 4)
    const [from, to] = [heights?.[i / 2] ?? 0, heights?.[i / 2 + 1] ?? 0]
    const count = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / PIECE))
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count
      if (!insideShape(ax + (bx - ax) * t, ay + (by - ay) * t, rings)) continue
      const height = from + (to - from) * t
      low = Math.min(low, height)
      high = Math.max(high, height)
    }
  }
  return high > -Infinity ? [low, high] : null
}

const toShape = (rings: readonly Coordinates[]): Polygon =>
  rings.map((ring) =>
    Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2] ?? 0, ring[i * 2 + 1] ?? 0]),
  )

function areaOf(ring: Coordinates): number {
  let sum = 0
  for (let i = 0; i < ring.length; i += 2) {
    const next = (i + 2) % ring.length
    sum += (ring[i] ?? 0) * (ring[next + 1] ?? 0) - (ring[next] ?? 0) * (ring[i + 1] ?? 0)
  }
  return Math.abs(sum) / 2
}

/** The library repeats the first point of a ring at its end. We leave it out. */
const toParts = (shapes: MultiPolygon, foot: number, top: number): BuildingPart[] =>
  shapes
    .map((shape) => ({ foot, top, rings: shape.map((ring) => ring.slice(0, -1).flat()) }))
    .filter(({ rings: [outline = []] }) => areaOf(outline) > CRUMB)

/** A wall with a gap along a line, `half` metres to both sides of it. */
export function openAlong(
  rings: readonly Coordinates[],
  height: number,
  line: Coordinates,
  half: number,
): BuildingPart[] | null {
  const gap = toShape([outlineOfDeck(line, half, 0)])
  const whole = toShape(rings)
  if (polygonClipping.intersection(whole, gap).length === 0) return null
  return toParts(polygonClipping.difference(whole, gap), 0, height)
}

/**
 * Opens a building where roads pass through it. On the map, an arch or a gate is only an outline. Without this it would
 * be a solid block across the road. Returns null when no road has to pass.
 */
export function openForPassages(
  rings: readonly Coordinates[],
  height: number,
  corridors: readonly Corridor[],
): BuildingPart[] | null {
  const ways = corridors
    .flatMap(({ shape, ...road }) => {
      const inside = heightsInside({ shape, ...road }, rings)
      // A house below a bridge can stay as it is.
      return inside && height > inside[0] + STEP ? [{ shape, foot: inside[1] + CLEAR }] : []
    })
    .sort((a, b) => b.foot - a.foot)
  const [first, ...others] = ways.map(({ shape }) => shape)
  if (!first) return null
  const whole = toShape(rings)
  const parts = toParts(polygonClipping.difference(whole, first, ...others), 0, height)
  // Where two roads cross inside, the higher one decides how much room there is.
  let taken: MultiPolygon = []
  for (const foot of new Set(ways.map((way) => Math.round(way.foot * 10) / 10))) {
    const same = ways.filter((way) => Math.round(way.foot * 10) / 10 === foot)
    const [one, ...more] = same.map(({ shape }) => shape)
    if (!one) continue
    const open = polygonClipping.union(one, ...more)
    const spanned = polygonClipping.intersection(whole, open)
    const free = taken.length > 0 ? polygonClipping.difference(spanned, taken) : spanned
    if (height - foot >= THINNEST_BEAM) parts.push(...toParts(free, foot, height))
    taken = taken.length > 0 ? polygonClipping.union(taken, open) : open
  }
  return parts
}
