/** The streets of a tile, cut into links from junction to junction. Made by the worker, read by the traffic. */
import { ROAD_RANK } from '@/config/city.ts'
import { isDriven, roadLayer } from '@/engine/city/build/ground.ts'
import { quantise, ROAD_KINDS, type RoadPiece, type Tile } from '@/shared/tile.ts'

/** Numbers for each link: first point, number of points, half the width, room to the left, kind and what else is known. */
export const LINK_STRIDE = 6
/** Numbers for each point: x, y and the height of the surface. */
export const POINT_STRIDE = 3

export const LINK = { oneway: 1, shops: 2, side: 4 } as const

export interface RoadLinks {
  readonly links: Float32Array<ArrayBuffer>
  readonly points: Float32Array<ArrayBuffer>
  /** The middle of every tram track in this tile, as separate lists of x and y. */
  readonly tracks: readonly (readonly number[])[]
}

/** Metres. Nobody drives through anything narrower. */
const NARROWEST = 3.2

const isBusy = (road: RoadPiece): boolean =>
  isDriven(road) &&
  !road.restricted &&
  road.kind !== 'track' &&
  road.kind !== 'service' &&
  road.width >= NARROWEST

/**
 * One name for a place. Roads that meet share a point on the map, and tiles store it in exact steps of 5 cm, so the
 * same place always gets the same name, also in the next tile.
 */
export const placeKey = (x: number, y: number): number =>
  (quantise(x) + 2 ** 20) * 2 ** 21 + quantise(y) + 2 ** 20

/**
 * Metres from the middle of a one-way street to its left edge. On the map, the two directions of a main street often lie
 * closer together than they are wide. Then each gets half of the room, otherwise oncoming traffic would meet.
 */
function roomLeft(road: RoadPiece, others: readonly RoadPiece[], from: number, to: number): number {
  let room = road.width / 2
  if (!road.oneway) return room
  const { points } = road
  for (let i = from; i < to; i++) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i * 2, i * 2 + 4)
    const [dx, dy] = [bx - ax, by - ay]
    const length = Math.hypot(dx, dy) || 1
    const [x, y] = [(ax + bx) / 2, (ay + by) / 2]
    for (const { points: line, level, oneway } of others) {
      if (!oneway || level !== road.level) continue
      for (let k = 0; k + 3 < line.length; k += 2) {
        const [cx, cy] = [line[k] ?? 0, line[k + 1] ?? 0]
        const [ex, ey] = [(line[k + 2] ?? 0) - cx, (line[k + 3] ?? 0) - cy]
        const against = (dx * ex + dy * ey) / (length * (Math.hypot(ex, ey) || 1)) < -0.8
        if (!against) continue
        const t = Math.max(
          0,
          Math.min(1, ((x - cx) * ex + (y - cy) * ey) / (ex * ex + ey * ey || 1)),
        )
        const [ox, oy] = [cx + ex * t - x, cy + ey * t - y]
        const left = (dx * oy - dy * ox) / length
        const beside = Math.hypot(ox, oy)
        if (left > beside * 0.8 && left > 1) room = Math.min(room, left / 2)
      }
    }
  }
  return room
}

export function buildLinks(tile: Tile): RoadLinks {
  const roads = tile.roads.filter(isBusy)
  const uses = new Map<number, number>()
  const keyAt = ({ points }: RoadPiece, i: number): number =>
    placeKey(points[i * 2] ?? 0, points[i * 2 + 1] ?? 0)
  for (const road of roads)
    for (let i = 0; i * 2 < road.points.length; i++) {
      const key = keyAt(road, i)
      uses.set(key, (uses.get(key) ?? 0) + 1)
    }
  const around = [...roads, ...tile.beyond]
  const links: number[] = []
  const points: number[] = []
  for (const road of roads) {
    const lift = roadLayer(road)
    const last = road.points.length / 2 - 1
    const code =
      (road.oneway ? LINK.oneway : 0) |
      (road.shops === 'none' ? 0 : LINK.shops) |
      (road.link ? LINK.side : 0)
    let from = 0
    for (let i = 1; i <= last; i++) {
      if (i < last && (uses.get(keyAt(road, i)) ?? 0) < 2) continue
      links.push(points.length / POINT_STRIDE, i - from + 1, road.width / 2)
      links.push(roomLeft(road, around, from, i))
      links.push(ROAD_KINDS.indexOf(road.kind), code)
      for (let k = from; k <= i; k++)
        points.push(
          road.points[k * 2] ?? 0,
          road.points[k * 2 + 1] ?? 0,
          (road.heights?.[k] ?? 0) + lift,
        )
      from = i
    }
  }
  return {
    links: new Float32Array(links),
    points: new Float32Array(points),
    tracks: tile.tracks,
  }
}

export const buffersOfLinks = ({ links, points }: RoadLinks): ArrayBuffer[] => [
  links.buffer,
  points.buffer,
]

/** Bigger streets go first at a junction. */
export const rankOf = (kind: number): number => ROAD_RANK[ROAD_KINDS[kind] ?? 'street']
