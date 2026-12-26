import type { Coordinates } from './tile.ts'

/**
 * Half the side of the smallest square house, in metres. Anything thinner is a wall and has no rooms.
 * Many houses in the old quarters are only 6 or 7 metres wide.
 */
const THINNEST_ROOM = 2.4

/** Reads a closed outline: after the last point comes the first one again. */
export const at = (points: Coordinates, i: number): number => points[i % points.length] ?? 0

/** Twice the area; positive when the ring runs anticlockwise. */
export function turn(ring: Coordinates): number {
  let sum = 0
  for (let i = 0; i < ring.length; i += 2)
    sum += at(ring, i) * at(ring, i + 3) - at(ring, i + 2) * at(ring, i + 1)
  return sum
}

export function reversed(ring: Coordinates): number[] {
  const out: number[] = []
  for (let i = ring.length - 2; i >= 0; i -= 2) out.push(at(ring, i), at(ring, i + 1))
  return out
}

/** With the outside anticlockwise and the holes clockwise, the building is always on the left of its edges. */
export const orient = (rings: readonly Coordinates[]): Coordinates[] =>
  rings.map((ring, i) => (turn(ring) > 0 === (i === 0) ? ring : reversed(ring)))

export function lengthAround(outline: Coordinates): number {
  let around = 0
  for (let i = 0; i < outline.length; i += 2)
    around += Math.hypot(
      at(outline, i + 2) - at(outline, i),
      at(outline, i + 3) - at(outline, i + 1),
    )
  return around
}

/** A long shape has an area of about half its outline times its thickness. */
export const isThin = (outline: Coordinates): boolean =>
  turn(outline) / lengthAround(outline) < THINNEST_ROOM

/** Direction of the longest wall. Things on a roof stand in line with it. */
export function longestWall(outline: Coordinates): { east: number; north: number } {
  let [longest, east, north] = [0, 1, 0]
  for (let i = 0; i < outline.length; i += 2) {
    const [dx, dy] = [at(outline, i + 2) - at(outline, i), at(outline, i + 3) - at(outline, i + 1)]
    const length = Math.hypot(dx, dy)
    if (length > longest) [longest, east, north] = [length, dx / length, dy / length]
  }
  return { east, north }
}

/** Moves every edge of a ring to its left by the same distance. Sharp corners move at most three times as far. */
export function inset(ring: Coordinates, distance: number): number[] {
  const out: number[] = []
  const n = ring.length
  for (let i = 0; i < n; i += 2) {
    const [x, y] = [at(ring, i), at(ring, i + 1)]
    const [px, py] = [at(ring, i + n - 2), at(ring, i + n - 1)]
    const [nx, ny] = [at(ring, i + 2), at(ring, i + 3)]
    const before = Math.hypot(x - px, y - py) || 1
    const after = Math.hypot(nx - x, ny - y) || 1
    // The left side of each edge.
    const [ax, ay] = [-(y - py) / before, (x - px) / before]
    const [bx, by] = [-(ny - y) / after, (nx - x) / after]
    const scale = distance / Math.max(1 / 3, 1 + ax * bx + ay * by)
    out.push(x + (ax + bx) * scale, y + (ay + by) * scale)
  }
  return out
}

/** Two edges that turn less than this at a corner count as one straight front. */
const STRAIGHT = 0.12

export interface MovedOutline {
  readonly ring: Coordinates
  /** Where each edge of the old outline is now: x0, y0, x1, y1. */
  readonly edges: readonly (readonly [number, number, number, number])[]
}

/**
 * Moves every edge of a ring to its left by its own distance, for example only the front of a house.
 * Returns null when the shape would turn inside out.
 */
export function moveEdges(ring: Coordinates, distances: readonly number[]): MovedOutline | null {
  const count = ring.length / 2
  const edges = distances.map((distance, i) => {
    const [ax, ay, bx, by] = [0, 1, 2, 3].map((k) => at(ring, i * 2 + k)) as [
      number,
      number,
      number,
      number,
    ]
    const length = Math.hypot(bx - ax, by - ay) || 1
    const [east, north] = [(bx - ax) / length, (by - ay) / length]
    return { x: ax - north * distance, y: ay + east * distance, east, north, length, distance }
  })
  const starts: [number, number][] = []
  const ends: [number, number][] = []
  for (let i = 0; i < count; i++) {
    const before = (i + count - 1) % count
    const [a, b] = [edges[before], edges[i]]
    if (!a || !b) return null
    const cross = a.east * b.north - a.north * b.east
    if (Math.abs(cross) < STRAIGHT) {
      // On a straight front a step stays between the two parts, because their lines never meet.
      const end: [number, number] = [a.x + a.east * a.length, a.y + a.north * a.length]
      const start: [number, number] = [b.x, b.y]
      const same = Math.abs(a.distance - b.distance) < 0.01
      ends[before] = same ? start : end
      starts[i] = start
      continue
    }
    const along = ((b.x - a.x) * b.north - (b.y - a.y) * b.east) / cross
    starts[i] = ends[before] = [a.x + a.east * along, a.y + a.north * along]
  }
  const moved: number[] = []
  const result: [number, number, number, number][] = []
  for (let i = 0; i < count; i++) {
    const [start, end, edge] = [starts[i], ends[i], edges[i]]
    if (!start || !end || !edge) return null
    const forward = (end[0] - start[0]) * edge.east + (end[1] - start[1]) * edge.north
    if (forward < 0.02) return null
    result.push([...start, ...end])
    const next = starts[(i + 1) % count]
    moved.push(...start)
    if (next && Math.hypot(next[0] - end[0], next[1] - end[1]) > 0.02) moved.push(...end)
  }
  return crossesItself(moved) ? null : { ring: moved, edges: result }
}

function crossesItself(ring: Coordinates): boolean {
  const count = ring.length / 2
  const side = (i: number, j: number, k: number): number =>
    (at(ring, j * 2) - at(ring, i * 2)) * (at(ring, k * 2 + 1) - at(ring, i * 2 + 1)) -
    (at(ring, j * 2 + 1) - at(ring, i * 2 + 1)) * (at(ring, k * 2) - at(ring, i * 2))
  for (let i = 0; i < count; i++)
    for (let k = i + 2; k < count; k++) {
      if (i === 0 && k === count - 1) continue
      const [a, b, c, d] = [i, i + 1, k, (k + 1) % count]
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true
    }
  return false
}
