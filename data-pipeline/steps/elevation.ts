import type { Database } from '../lib/db.ts'
import { raiseRoads, type ElevationRoad, type RaisedLine } from '../lib/elevation.ts'
import { log } from '../lib/log.ts'
import { roundSlopes } from '../lib/round-slopes.ts'

/** Metres for one level. Estimates: the map doesn't say how high a bridge is. */
const ABOVE_TRAFFIC = 6
const ABOVE_CANAL = 1.2
const BELOW_STREET = -5.5
const FOOT_TUNNEL = -3.2
/** A bridge longer than this is a real flyover, even when we can't see what is below it. */
const LONG = 60
/** Square metres. The Tigris and its large branches, not garden ponds. */
const RIVER = 200_000

interface RaisedRow {
  readonly id: string
  readonly level: number
  readonly length: number
  readonly traffic: boolean
  readonly river: boolean
  /** One of its ends is in the river. */
  readonly ends: boolean
  readonly water: boolean
}

function targetHeight(row: RaisedRow, foot: boolean): number {
  const { level, length, traffic, river, ends, water } = row
  if (level < 0) return foot ? FOOT_TUNNEL : BELOW_STREET * -level
  // A short footbridge that ends in the river leads to boats, not to the other bank. Without a model of its landing
  // it stays flat, and the path ends at the water.
  if (foot && ends && !traffic && length < LONG) return 0
  if (traffic || river) return ABOVE_TRAFFIC * level
  return water || length < LONG ? ABOVE_CANAL : ABOVE_TRAFFIC * level
}

/** Bridges are often cut into short pieces. Connected pieces of one level get the height of the highest one. */
function agreeOnHeights(roads: ElevationRoad[], levels: ReadonlyMap<string, number>): void {
  const users = new Map<string, number[]>()
  roads.forEach((road, i) => {
    if (road.target === 0) return
    for (const ref of road.refs) users.set(ref, [...(users.get(ref) ?? []), i])
  })
  const done = new Set<number>()
  for (const first of new Set([...users.values()].flat())) {
    if (done.has(first)) continue
    const group = new Set([first])
    const level = levels.get(roads[first]?.id ?? '')
    for (const i of group)
      for (const ref of roads[i]?.refs ?? [])
        for (const next of users.get(ref) ?? [])
          if (levels.get(roads[next]?.id ?? '') === level) group.add(next)
    const target = [...group].reduce((best, i) => {
      const own = roads[i]?.target ?? 0
      return Math.abs(own) > Math.abs(best) ? own : best
    }, 0)
    for (const i of group) {
      done.add(i)
      const road = roads[i]
      if (road) roads[i] = { ...road, target }
    }
  }
}

/** Heights for every bridge, tunnel and ramp in the city, by road id. */
export async function readRaisedRoads(db: Database): Promise<Map<string, RaisedLine>> {
  await db.run(
    'CREATE OR REPLACE TEMP TABLE raised AS SELECT id, level, g FROM roads WHERE level <> 0',
  )
  const others = {
    road: 'SELECT g, level FROM roads',
    rail: "SELECT g, NULL FROM ways WHERE tags['railway'] IN ('rail', 'light_rail')",
    river: `SELECT g, NULL FROM areas WHERE kind = 'water' AND ST_Area(g) > ${RIVER}`,
    water: "SELECT g, NULL FROM areas WHERE kind = 'water'",
  }
  // Find everything that touches first and compare levels later: together, DuckDB leaves its spatial index unused.
  await db.run(
    'CREATE OR REPLACE TEMP TABLE touching (id BIGINT, what VARCHAR, level INT, a GEOMETRY, b GEOMETRY)',
  )
  for (const [what, query] of Object.entries(others))
    await db.run(
      `INSERT INTO touching SELECT r.id, '${what}', o.level, r.g, o.g FROM raised r JOIN (${query}) o(g, level) ON ST_Intersects(r.g, o.g)`,
    )
  const raised =
    await db.all<RaisedRow>(`SELECT r.id::VARCHAR AS id, r.level, ST_Length(r.g) AS length,
      coalesce(bool_or(what = 'rail' OR what = 'road' AND t.level < r.level), false) AS traffic,
      coalesce(bool_or(what = 'river'), false) AS river, coalesce(bool_or(what = 'water'), false) AS water,
      coalesce(bool_or(what = 'river' AND (ST_Within(ST_StartPoint(a), b) OR ST_Within(ST_EndPoint(a), b))), false) AS ends
    FROM raised r LEFT JOIN (SELECT * FROM touching WHERE ST_Crosses(a, b)) t USING (id) GROUP BY ALL`)
  const facts = new Map(raised.map((row) => [row.id, row]))
  const rows = await db.all<{ id: string; kind: string; refs: string[]; line: string }>(
    'SELECT id::VARCHAR AS id, kind, refs::VARCHAR[] AS refs, ST_AsGeoJSON(g) AS line FROM roads ORDER BY id',
  )
  const roads = rows.map((row): ElevationRoad => {
    const fact = facts.get(row.id)
    const foot = ['path', 'pedestrian', 'promenade'].includes(row.kind)
    return {
      id: row.id,
      refs: row.refs,
      points: (JSON.parse(row.line) as { coordinates: number[][] }).coordinates.flat(),
      target: fact ? targetHeight(fact, foot) : 0,
      stairs: foot,
    }
  })
  agreeOnHeights(roads, new Map(raised.map(({ id, level }) => [id, level])))
  const lines = roundSlopes(roads, raiseRoads(roads))
  log(`heights: ${raised.length} bridges and tunnels, ${lines.size} roads with a slope or a height`)
  return lines
}
