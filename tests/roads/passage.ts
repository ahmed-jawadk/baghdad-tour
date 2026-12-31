/**
 * Measures how much of a road is free, every two metres and from edge to edge.
 *
 * The rider in rider.ts rides each piece of road alone and is done a few metres before its end, so he never met a wall
 * between two pieces. This looks at every place, and also at the lanes beside the middle.
 */
import { expect } from 'vitest'
import { BIKE } from '../../src/config/ride.ts'
import { divided, ribbon, type RibbonStop } from '../../src/engine/city/build/ribbon.ts'
import { visitNear } from '../../src/engine/ride/segment-grid.ts'
import { tileIndex, tileKey, type RoadPiece } from '../../src/shared/tile.ts'
import { ground } from './rider.ts'

/** Metres between two places. A wall counts for the place that is closest to it. */
const EVERY = 2
/** A wall counts when it is higher than a kerb and begins lower than the head of the rider. */
const BODY = { from: 0.35, to: 1.3 } as const
/** Metres that must be free for the middle of the bike. */
const NARROWEST = 1

/** The widest gap between the walls at one place of a road, for the middle of the bike. */
function gapAt({ x, y, height, leftX, leftY }: RibbonStop, half: number): number {
  const length = Math.hypot(leftX, leftY) || 1
  const [east, north] = [leftX / length, leftY / length]
  const reach = half + EVERY
  const tiles = new Set(
    [-reach, reach].flatMap((dx) =>
      [-reach, reach].map((dy) => tileKey(tileIndex(x + dx), tileIndex(y + dy))),
    ),
  )
  const walls: [from: number, to: number][] = []
  for (const key of tiles) {
    const grid = ground(key)?.walls
    if (!grid) continue
    for (let aside = -half; aside <= half; aside += 1)
      visitNear(grid, x + east * aside, y + north * aside, (i) => {
        const at = (offset: number): number => grid.items[i + offset] ?? 0
        // Seen from the road: metres forward, and metres to the left.
        const [ax, ay, bx, by] = [at(0) - x, at(1) - y, at(2) - x, at(3) - y]
        const [a, b] = [ax * north - ay * east, bx * north - by * east]
        const [left, right] = [ax * east + ay * north, bx * east + by * north]
        const share = (forward: number): number =>
          Math.abs(b - a) < 1e-6 ? 0 : Math.max(0, Math.min(1, (forward - a) / (b - a)))
        if (Math.min(a, b) > EVERY / 2 || Math.max(a, b) < -EVERY / 2) return
        const level = Math.abs(b - a) < 1e-6
        const [t0, t1] = level ? [0, 1] : [share(-EVERY / 2), share(EVERY / 2)]
        const middle = (t0 + t1) / 2
        const low = at(4) + (at(6) - at(4)) * middle
        const top = at(5) + (at(7) - at(5)) * middle
        if (top < height + BODY.from || low > height + BODY.to) return
        const ends = [t0, t1].map((t) => left + (right - left) * t)
        walls.push([Math.min(...ends) - BIKE.halfWidth, Math.max(...ends) + BIKE.halfWidth])
      })
  }
  let [gap, free] = [0, -half]
  for (const [from, to] of walls.sort((p, q) => p[0] - q[0])) {
    gap = Math.max(gap, Math.min(from, half) - free)
    free = Math.max(free, to)
  }
  return Math.max(gap, half - free)
}

/** Fails when a bridge is closed anywhere, or when more than `most` other places are. */
export function reportGaps(roads: readonly RoadPiece[], most: number): void {
  const closed = roads.flatMap((road) => {
    const stops = divided(ribbon(road.points, road.heights), EVERY)
    return stops
      .filter((stop) => gapAt(stop, road.width / 2) < NARROWEST)
      .map(({ x, y, height }) => ({ road, place: [x, y, height].map((v) => v.toFixed(1)) }))
  })
  const lines = closed.map(
    ({ road, place }) =>
      `${road.kind} ${road.name?.ar ?? '-'} level ${road.level}: closed at ${place.join(' ')}`,
  )
  console.log(`${closed.length} places closed on ${roads.length} roads\n${lines.join('\n')}`)
  expect(closed.filter(({ road }) => road.level > 0)).toEqual([])
  expect(closed.length).toBeLessThanOrEqual(most)
}
