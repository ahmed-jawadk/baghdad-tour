import type { LandmarkSite } from '@/shared/landmarks.ts'
import { distanceToLine, insideRing } from './geometry.ts'

/** On a bridge, whatever is closer than this many metres is more interesting, such as the arch that stands on it. */
const BEHIND_OTHERS = 30

/** Metres from a point to the outline of a place, 0 inside it. A statue is only a point. */
function distanceTo({ x: sx, y: sy, shapes }: LandmarkSite, x: number, y: number): number {
  const outlines = shapes.flatMap((rings) => rings.slice(0, 1))
  if (outlines.length === 0) return Math.hypot(sx - x, sy - y)
  return Math.min(
    ...outlines.map((ring) =>
      insideRing(x, y, ring) ? 0 : distanceToLine(x, y, [...ring, ...ring.slice(0, 2)]),
    ),
  )
}

/** The famous place that you stand in front of, or null when none is within `reach` metres, or within its own distance. */
export function nearestLandmark(
  sites: readonly LandmarkSite[],
  x: number,
  y: number,
  reach: number,
): string | null {
  let best: { id: string | null; away: number } = { id: null, away: Infinity }
  for (const site of sites) {
    const away = Math.max(distanceTo(site, x, y), site.deck ? BEHIND_OTHERS : 0)
    if (away < Math.min(best.away, site.greet ?? reach)) best = { id: site.id, away }
  }
  return best.id
}
