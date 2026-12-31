import type { Polygon } from 'polygon-clipping'
import type { Database } from '../lib/db.ts'
import type { RaisedLine } from '../lib/elevation.ts'
import { log } from '../lib/log.ts'
import type { Corridor } from '../lib/passages.ts'

/** Metres of free room on both sides of the asphalt. */
const BESIDE = 0.8

interface CrossingRow {
  readonly building: string
  readonly road: string
  readonly line: string
  readonly shape: string
}

/**
 * The roads for vehicles that run through each building, by building id.
 *
 * Two sorts stay closed: car parks, because the roads on the map lie inside them, and driveways that end in a building.
 */
export async function readCorridors(
  db: Database,
  raised: ReadonlyMap<string, RaisedLine>,
): Promise<Map<string, Corridor[]>> {
  const rows = await db.all<CrossingRow>(`WITH crossing AS (
      SELECT b.id AS building, b.g AS house, r.* FROM buildings b JOIN roads r ON ST_Intersects(b.g, r.g)
      WHERE r.level >= 0 AND r.kind NOT IN ('path', 'pedestrian')),
    parking AS (SELECT DISTINCT c.building FROM crossing c JOIN traced t ON ST_Equals(c.house, t.g)
      WHERE t.tags['amenity'] = 'parking' OR t.tags['building'] = 'parking'),
    uses AS (SELECT ref, count(*) AS n FROM (SELECT unnest(refs) AS ref FROM roads) GROUP BY ref)
    SELECT c.building::VARCHAR AS building, c.id::VARCHAR AS road, ST_AsGeoJSON(c.g) AS line,
      ST_AsGeoJSON(ST_Buffer(c.g, c.width / 2 + ${BESIDE}, 4)) AS shape
    FROM crossing c JOIN uses a ON a.ref = c.refs[1] JOIN uses z ON z.ref = c.refs[-1]
    WHERE c.building NOT IN (SELECT building FROM parking)
      AND NOT (a.n = 1 AND ST_Contains(c.house, ST_StartPoint(c.g)))
      AND NOT (z.n = 1 AND ST_Contains(c.house, ST_EndPoint(c.g)))
    ORDER BY c.building, c.id`)
  const corridors = new Map<string, Corridor[]>()
  for (const { building, road, line, shape } of rows) {
    const flat = (JSON.parse(line) as { coordinates: number[][] }).coordinates.flat()
    const { points, heights } = raised.get(road) ?? { points: flat, heights: null }
    const list = corridors.get(building) ?? []
    list.push({
      shape: (JSON.parse(shape) as { coordinates: Polygon }).coordinates,
      points,
      heights,
    })
    corridors.set(building, list)
  }
  log(`${corridors.size} buildings stand across a road`)
  return corridors
}
