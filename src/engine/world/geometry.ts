import type { Coordinates } from '@/shared/tile.ts'

export function insideRing(x: number, y: number, ring: Coordinates): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const xi = ring[i] ?? 0
    const yi = ring[i + 1] ?? 0
    const xj = ring[j] ?? 0
    const yj = ring[j + 1] ?? 0
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** The first ring is the outline and the others are holes, so an odd number of hits means inside. */
export const insideShape = (x: number, y: number, rings: readonly Coordinates[]): boolean =>
  rings.reduce((hits, ring) => hits + (insideRing(x, y, ring) ? 1 : 0), 0) % 2 === 1

export function distanceToLine(x: number, y: number, points: Coordinates): number {
  let best = Infinity
  for (let i = 0; i + 3 < points.length; i += 2) {
    const ax = points[i] ?? 0
    const ay = points[i + 1] ?? 0
    const dx = (points[i + 2] ?? 0) - ax
    const dy = (points[i + 3] ?? 0) - ay
    const length = dx * dx + dy * dy
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length))
    best = Math.min(best, Math.hypot(ax + t * dx - x, ay + t * dy - y))
  }
  return best
}
