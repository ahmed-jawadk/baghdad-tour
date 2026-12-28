import type { TrafficSignal } from '../../src/shared/world.ts'
import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'

/** Metres. Lights this close to each other belong to one crossing and change together. */
const ONE_CROSSING = 115
/** Metres that a light may stand behind the middle of its crossing and still count as one in front of it. */
const PAST_MIDDLE = 3

interface SignalRow {
  readonly id: string
  readonly x: number
  readonly y: number
  /** What the map says about the side it is for: forward, backward or nothing. */
  readonly side: string
  readonly oneway: boolean
  readonly half: number
  /** Direction of the street before and after the light, in radians clockwise from north. Null where it ends. */
  readonly come: number | null
  readonly go: number | null
}

const round = (value: number, digits: number): number =>
  Math.round(value * 10 ** digits) / 10 ** digits

/** Numbers every light with its crossing: the first light within reach decides, and so on from light to light. */
function crossingsOf(places: readonly { readonly x: number; readonly y: number }[]): number[] {
  const crossing = places.map((_, i) => i)
  for (const start of crossing.keys()) {
    if (crossing[start] !== start) continue
    const queue = [start]
    for (let i = queue.pop(); i !== undefined; i = queue.pop())
      for (const [j, other] of places.entries()) {
        const { x, y } = places[i] ?? other
        if (crossing[j] !== j || j <= start || Math.hypot(other.x - x, other.y - y) > ONE_CROSSING)
          continue
        crossing[j] = start
        queue.push(j)
      }
  }
  const order = [...new Set(crossing)]
  return crossing.map((c) => order.indexOf(c))
}

/**
 * Baghdad's real traffic lights, as far as they are on the map. The map says where they stand, but not when they
 * change, so the times are ours (see src/config/traffic.ts).
 */
export async function readSignals(db: Database): Promise<TrafficSignal[]> {
  const rows = await db.all<SignalRow>(`WITH lights AS (
      SELECT id, coalesce(tags['traffic_signals:direction'], '') AS side, g FROM points WHERE tags['highway'] = 'traffic_signals'),
    streets AS (
      SELECT r.oneway, r.width / 2 AS half, r.g, u.ref, u.pos FROM (
        SELECT * FROM roads WHERE level = 0 AND kind NOT IN ('path', 'pedestrian', 'promenade', 'track', 'service') AND NOT restricted) r,
        LATERAL unnest(r.refs) WITH ORDINALITY AS u(ref, pos)
      WHERE len(r.refs) = ST_NPoints(r.g))
    SELECT l.id::VARCHAR AS id, ST_X(l.g) AS x, ST_Y(l.g) AS y, l.side, s.oneway, s.half,
      CASE WHEN s.pos > 1 THEN ST_Azimuth(ST_PointN(s.g, (s.pos - 1)::INT), ST_PointN(s.g, s.pos::INT)) END AS come,
      CASE WHEN s.pos < ST_NPoints(s.g) THEN ST_Azimuth(ST_PointN(s.g, s.pos::INT), ST_PointN(s.g, (s.pos + 1)::INT)) END AS go
    FROM lights l JOIN streets s ON s.ref = l.id ORDER BY l.id, s.pos`)

  // One row for every direction from which traffic reaches a light.
  const reached = rows.flatMap(({ id, x, y, side, oneway, half, come, go }) => {
    const forward = side !== 'backward' && come !== null ? [come] : []
    const backward = !oneway && side !== 'forward' && go !== null ? [go + Math.PI] : []
    return [...forward, ...backward].map((heading) => ({
      id,
      x,
      y,
      half,
      heading,
      sure: side !== '',
    }))
  })
  const crossings = crossingsOf(reached)
  const signals = reached.flatMap(({ x, y, half, heading, sure }, i): TrafficSignal[] => {
    const crossing = crossings[i] ?? 0
    const own = reached.filter((_, j) => crossings[j] === crossing)
    const middle = [
      own.reduce((sum, s) => sum + s.x, 0) / own.length,
      own.reduce((sum, s) => sum + s.y, 0) / own.length,
    ] as const
    const ahead = (middle[0] - x) * Math.sin(heading) + (middle[1] - y) * Math.cos(heading)
    // Where the map names no side, a light is for those who still have the crossing in front of them.
    if (!sure && ahead < -PAST_MIDDLE) return []
    const across = Math.abs(Math.sin(heading - (own[0]?.heading ?? 0))) > Math.SQRT1_2
    return [
      {
        ...{ x: round(x, 2), y: round(y, 2), heading: round(heading, 4), half: round(half, 1) },
        ...{ crossing, phase: across ? 1 : 0 },
      },
    ]
  })
  log(
    `${signals.length} traffic lights at ${new Set(signals.map((s) => s.crossing)).size} crossings`,
  )
  return signals
}
