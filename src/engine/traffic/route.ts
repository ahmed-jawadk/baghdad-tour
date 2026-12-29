/** Which way a vehicle goes next, and where on the street it drives. */
import { ROAD_RANK } from '@/config/city.ts'
import { VEHICLE_TYPES, type VehicleKind } from '@/config/traffic.ts'
import { ribbon } from '@/engine/city/build/ribbon.ts'
import { PROMENADE } from '@/config/promenade.ts'
import { POINT_STRIDE } from './road-links.ts'
import type { Link, RoadNode } from './road-net.ts'

/** One link in one direction. `back` goes against its points. */
export interface Leg {
  readonly link: Link
  readonly back: boolean
}

export type LanePoint = readonly [x: number, y: number, up: number]

/** Metres between a vehicle and the edge of its street or the middle line. */
const EDGE = 0.3
const MIDDLE = 0.15
const LANE = 3.2

export const startOf = ({ link, back }: Leg): RoadNode => (back ? link.to : link.from)
export const endOf = ({ link, back }: Leg): RoadNode => (back ? link.from : link.to)

/** How far to the right of the middle a vehicle may drive. Iraq drives on the right. */
export function lanesOf(
  { half, left, oneway }: Link,
  kind: VehicleKind,
): readonly [number, number] {
  const { width } = VEHICLE_TYPES[kind]
  const most = half - width / 2 - EDGE
  const least = oneway ? width / 2 + MIDDLE - left : width / 2 + MIDDLE
  // In a narrow alley everybody drives close to the middle.
  const only = oneway ? most : Math.max(0, most)
  return most < least ? [only, only] : [least, most]
}

/** Where on the street somebody likes to drive: a lane, or its edge for the slow ones. `taste` goes from 0 to 1. */
export function favouriteLane(link: Link, kind: VehicleKind, taste: number): number {
  const [least, most] = lanesOf(link, kind)
  if (link.kind === 'promenade' && kind === 'bicycle')
    return Math.min(most, link.half - PROMENADE.strip / 2)
  if (VEHICLE_TYPES[kind].slow) return Math.max(least, most - taste * 0.25)
  const room = most - least
  const lanes = Math.max(1, Math.floor(room / LANE) + 1)
  if (VEHICLE_TYPES[kind].leans) return least + room * (0.2 + taste * 0.7)
  // Long vehicles keep right.
  const lane =
    kind === 'bus' || kind === 'doubleDecker' ? lanes - 1 : Math.floor(taste * lanes * 0.999)
  return lanes === 1 ? least + room * 0.45 : least + (room * lane) / (lanes - 1)
}

/** The line of a lane, from its first point to its last, in the direction of travel. */
export function laneLine({ link, back }: Leg, offset: number): LanePoint[] {
  const flat: number[] = []
  const heights: number[] = []
  for (let i = 0; i < link.points.length; i += POINT_STRIDE) {
    flat.push(link.points[i] ?? 0, link.points[i + 1] ?? 0)
    heights.push(link.points[i + 2] ?? 0)
  }
  const side = back ? offset : -offset
  const line = ribbon(flat, heights).map(({ x, y, height, leftX, leftY }): LanePoint => [
    x + leftX * side,
    y + leftY * side,
    height,
  ])
  return back ? line.reverse() : line
}

const headingAt = ({ link: { points }, back }: Leg, end: boolean): number => {
  const last = points.length - POINT_STRIDE
  const [a, b] = end !== back ? [last - POINT_STRIDE, last] : [0, POINT_STRIDE]
  const heading = Math.atan2(
    (points[b] ?? 0) - (points[a] ?? 0),
    (points[b + 1] ?? 0) - (points[a + 1] ?? 0),
  )
  return back ? heading + Math.PI : heading
}

/** 0 goes straight on, and π turns around. */
const bend = (from: Leg, to: Leg): number => {
  const turn = headingAt(to, false) - headingAt(from, true)
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))
}

/** A turn sharper than this is only taken when there is no other way. Nobody drives like that in traffic. */
const SHARP = 2
const RARELY = 0.01

/** True when the street ends there and the only way on is back. */
const isDeadEnd = (leg: Leg): boolean => endOf(leg).links.every((link) => link === leg.link)

export const fits = (link: Link, kind: VehicleKind): boolean =>
  link.half * 2 >= VEHICLE_TYPES[kind].street && (link.life.shares[kind] ?? 0) > 0

/** Chooses the next leg, or null at the end of the known streets. Most people go straight on, and big streets attract. */
export function chooseNext(from: Leg, kind: VehicleKind, random: () => number): Leg | null {
  const node = endOf(from)
  const options: { leg: Leg; weight: number }[] = []
  for (const link of node.links)
    for (const back of [false, true]) {
      if ((back && link.oneway) || (back ? link.to : link.from) !== node) continue
      if (link === from.link && back !== from.back) continue
      const leg = { link, back }
      const angle = bend(from, leg)
      if (angle > 2.6 || (link === from.link && link.from !== link.to)) continue
      const straight = angle < 0.5 ? 3.5 : 1
      const size = 0.4 + ROAD_RANK[link.kind]
      const odd = angle > SHARP || isDeadEnd(leg) ? RARELY : 1
      options.push({ leg, weight: fits(link, kind) ? straight * size * odd : 0 })
    }
  let rest = random() * options.reduce((sum, { weight }) => sum + weight, 0)
  for (const { leg, weight } of options) if (weight > 0 && (rest -= weight) <= 0) return leg
  // Nothing suits this vehicle. A small one turns around, and a long one takes any street that is wide enough.
  const { turn, width } = VEHICLE_TYPES[kind]
  if (!from.link.oneway && turn <= 6) return { link: from.link, back: !from.back }
  return options.find(({ leg }) => leg.link.half * 2 > width * 2)?.leg ?? null
}
