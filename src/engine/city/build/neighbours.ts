import { distanceToLine, insideShape } from '@/engine/world/geometry.ts'
import { at } from '@/shared/outline.ts'
import type { Building, Coordinates, RoadPiece } from '@/shared/tile.ts'
import type { Corner } from './mesh-writer.ts'

/** One straight piece of an outline, seen from outside. */
export interface Wall {
  readonly ax: number
  readonly ay: number
  readonly bx: number
  readonly by: number
  readonly length: number
  /** Direction away from the building. */
  readonly out: Corner
}

export function wallBetween(ax: number, ay: number, bx: number, by: number): Wall {
  const length = Math.hypot(bx - ax, by - ay)
  return { ax, ay, bx, by, length, out: [(by - ay) / length, (ax - bx) / length, 0] }
}

/** All walls of a closed outline, without the ones that are too short to see. */
export function* wallsOf(ring: Coordinates): Generator<Wall> {
  for (let i = 0; i < ring.length; i += 2) {
    const wall = wallBetween(at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3))
    if (wall.length >= 0.05) yield wall
  }
}

interface Bounds<T> {
  readonly item: T
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

function boundsOf<T>(item: T, points: Coordinates): Bounds<T> {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (let i = 0; i < points.length; i += 2) {
    x0 = Math.min(x0, at(points, i))
    x1 = Math.max(x1, at(points, i))
    y0 = Math.min(y0, at(points, i + 1))
    y1 = Math.max(y1, at(points, i + 1))
  }
  return { item, x0, y0, x1, y1 }
}

/** Is there a building at a point? Asked for every wall, so it first compares simple rectangles. */
export class Neighbours {
  private readonly bounds: readonly Bounds<Building>[]

  constructor(buildings: readonly Building[]) {
    this.bounds = buildings.map((building) => boundsOf(building, building.rings[0] ?? []))
  }

  /** `away` is how many metres in front of the middle of the wall to look. */
  touches({ ax, ay, bx, by, out }: Wall, self: Building, away: number): boolean {
    return this.occupied((ax + bx) / 2 + out[0] * away, (ay + by) / 2 + out[1] * away, self)
  }

  occupied(x: number, y: number, self: Building): boolean {
    return this.bounds.some(
      ({ item, x0, y0, x1, y1 }) =>
        item !== self && x > x0 && x < x1 && y > y0 && y < y1 && insideShape(x, y, item.rings),
    )
  }
}

export interface Facing {
  readonly road: RoadPiece
  /** Metres between the wall and the edge of the road. */
  readonly gap: number
}

/** Steps in front of a wall to find out whether a street comes closer. */
const STEP = 1.5
const CLOSER = 1

/** Finds the street that a wall looks at. */
export class Streets {
  private readonly bounds: readonly Bounds<RoadPiece>[]

  constructor(roads: readonly RoadPiece[]) {
    this.bounds = roads.map((road) => boundsOf(road, road.points))
  }

  /** The nearest street in front of a wall, not further away than `reach` metres. */
  facing({ ax, ay, bx, by, out }: Wall, reach: number): Facing | null {
    const [x, y] = [(ax + bx) / 2, (ay + by) / 2]
    let best: Facing | null = null
    for (const { item: road, x0, y0, x1, y1 } of this.bounds) {
      const far = reach + road.width / 2
      if (x < x0 - far || x > x1 + far || y < y0 - far || y > y1 + far) continue
      const away = distanceToLine(x, y, road.points)
      const gap = away - road.width / 2
      if (gap > reach || (best && gap >= best.gap)) continue
      if (distanceToLine(x + out[0] * STEP, y + out[1] * STEP, road.points) > away - CLOSER)
        continue
      best = { road, gap }
    }
    return best
  }
}
