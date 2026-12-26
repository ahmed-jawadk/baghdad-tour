import type { Coordinates } from './tile.ts'

/** Thinner than this is a wall or a monument, such as the Freedom Monument, and not a building with rooms. */
const THINNEST_ROOM = 5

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
