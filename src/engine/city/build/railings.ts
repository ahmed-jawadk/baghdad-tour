import { ROAD_RANK } from '@/config/city.ts'
import { insideShape } from '@/engine/world/geometry.ts'
import type { Building, Coordinates, RoadPiece } from '@/shared/tile.ts'
import { cutAt, isDriven, SUNKEN_FROM, surfaceHeight } from './ground.ts'
import { beside, divided, ribbon, stopBetween, type RibbonStop } from './ribbon.ts'

/** Height of the walls beside bridges and above underpasses, in metres. */
export const RAILING = 0.95
/** Half the extra width of a bridge deck, and of the cut for an underpass, beside the road surface. */
export const DECK_EDGE = 0.35
export const CUT_EDGE = 0.5
/** Long pieces are divided, so an opening for a joining road is not longer than it has to be. */
const PIECE = 2.5
/** A road whose surface is this close in height joins or separates here, instead of passing above or below. */
const SAME_LEVEL = 2.2
/** A ramp gets walls where it is higher than this. */
const RAMP_FROM = 0.8
/** How far a wall must reach into another road before it opens. Two pieces of one road overlap a little in bends. */
const INSIDE = 0.45

/** Part of a wall beside a road without gaps. The heights of its stops are those of the road. */
export interface Railing {
  /** Metres left of the middle of the road. Negative is on the right. */
  readonly side: number
  readonly stops: readonly RibbonStop[]
}

/** Leaves out the parts of a wall that would stand in the way of another road at the same height. */
export function openForRoads(
  road: RoadPiece,
  stops: readonly RibbonStop[],
  side: number,
  others: readonly RoadPiece[],
  top: (stop: RibbonStop) => number = (stop) => stop.height,
): Railing[] {
  const joins = (stop: RibbonStop): boolean => {
    const [x, y] = beside(stop, side)
    return others.some((other) => {
      // The road itself counts too: in a sharp bend, its inner wall would run across it.
      if (other !== road && !isDriven(other)) return false
      const height = surfaceHeight(other, x, y, INSIDE)
      return height !== null && Math.abs(height - top(stop)) < SAME_LEVEL
    })
  }
  const parts: RibbonStop[][] = [[]]
  let last: RibbonStop | null = null
  for (const stop of divided(stops, PIECE)) {
    // On the outside of a bend the wall is longer than the road, and a narrow ramp fits between two stops.
    if (
      last &&
      divided([last, stop], PIECE / 4)
        .slice(1, -1)
        .some(joins)
    )
      parts.push([])
    if (joins(stop)) parts.push([])
    else parts.at(-1)?.push(stop)
    last = stop
  }
  return parts.filter((part) => part.length > 1).map((part) => ({ side, stops: part }))
}

/** The parts of a list whose members are all wanted. */
export function runs<T>(list: readonly T[], wanted: (item: T) => boolean): T[][] {
  const parts: T[][] = [[]]
  for (const item of list) {
    if (wanted(item)) parts.at(-1)?.push(item)
    else parts.push([])
  }
  return parts.filter((part) => part.length > 1)
}

/** The outlines of famous bridges. Their models bring their own piers, railings and sides. */
export type ModelledBridges = readonly (readonly Coordinates[])[]
export const modelledBridges = (buildings: readonly Building[]): ModelledBridges =>
  buildings.filter((b) => b.landmark && b.height === 0).map(({ rings }) => rings)

/** The parts of a road that lie outside of all famous bridges, cut exactly where those begin. */
export function besideModels(
  stops: readonly RibbonStop[],
  bridges: ModelledBridges,
): (readonly RibbonStop[])[] {
  const inside = ({ x, y }: RibbonStop): boolean =>
    bridges.some((rings) => insideShape(x, y, rings))
  const close = bridges.length > 0 ? divided(stops, PIECE) : []
  if (!close.some(inside)) return [stops]
  const parts: RibbonStop[][] = [[]]
  close.forEach((stop, i) => {
    const last = close[i - 1]
    const now = inside(stop)
    if (last && inside(last) !== now) {
      let [low, high] = [0, 1]
      for (let k = 0; k < 8; k++) {
        const middle = (low + high) / 2
        if (inside(stopBetween(last, stop, middle)) === now) high = middle
        else low = middle
      }
      const edge = stopBetween(last, stop, high)
      if (now) parts.at(-1)?.push(edge)
      else parts.push([edge])
    }
    if (!now) parts.at(-1)?.push(stop)
  })
  return parts.filter((part) => part.length > 1)
}

/** The walls on both sides of a bridge, and of the ramps that lead to it. */
export const bridgeRailings = (
  road: RoadPiece,
  roads: readonly RoadPiece[],
  bridges: ModelledBridges = [],
): Railing[] => {
  if (!road.heights || road.level < 0) return []
  const half = road.width / 2 + DECK_EDGE
  if (road.level === 0)
    return [half, -half]
      .flatMap((side) => openForRoads(road, ribbon(road.points, road.heights), side, roads))
      .flatMap(({ side, stops }) =>
        runs(stops, (stop) => stop.height > RAMP_FROM).map((run) => ({ side, stops: run })),
      )
  return cutAt(ribbon(road.points, road.heights), (h) => h >= SUNKEN_FROM).flatMap((stops) =>
    [half, -half].flatMap((side) =>
      openForRoads(road, stops, side, roads).flatMap((railing) =>
        besideModels(railing.stops, bridges).map((part) => ({ side, stops: part })),
      ),
    ),
  )
}

/** The low walls at street level that keep people from falling into an open underpass. */
export const underpassRailings = (road: RoadPiece, roads: readonly RoadPiece[]): Railing[] => {
  if (!road.heights || road.tunnel || !isDriven(road)) return []
  const half = road.width / 2 + CUT_EDGE
  const ground = roads.filter((r) => r.level === 0 && ROAD_RANK[r.kind] > 0)
  // Between two lanes that are both below the street there is no ground to stand on.
  const sunken = roads.filter(
    (r) => r !== road && !r.tunnel && r.heights?.some((h) => h < SUNKEN_FROM),
  )
  const hasGround = (side: number) => (stop: RibbonStop) => {
    const [x, y] = beside(stop, side)
    return !sunken.some((r) => (surfaceHeight(r, x, y, -CUT_EDGE - 0.4) ?? 0) < SUNKEN_FROM)
  }
  return cutAt(ribbon(road.points, road.heights), (h) => h < SUNKEN_FROM).flatMap((stops) =>
    [half, -half]
      .flatMap((side) => openForRoads(road, stops, side, ground, () => 0))
      .flatMap(({ side, stops: part }) =>
        runs(part, hasGround(side)).map((run) => ({ side, stops: run })),
      ),
  )
}
