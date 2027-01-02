import { readFileSync } from 'node:fs'
import { lonLatToWorld } from '../../src/shared/geo.ts'
import { FILES } from '../config.ts'
import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'

/** Metres from the edge on the map into the park. On the edge itself, some streets would cut off long pieces. */
const INSIDE = 2
/** Metres that stay free beside a street and beside a building. */
const FREE = { road: 0.8, building: 0.3 } as const
/** Shorter pieces between two openings are left out. */
const SHORTEST = 3

interface Park {
  readonly ar: string
  /** Its edge on the map. */
  readonly way: number
  /** Circles without a fence, where the model of a gate brings its own walls. */
  readonly gaps?: readonly { readonly lon: number; readonly lat: number; readonly metres: number }[]
}

/** The fences of parks as lines in world metres, open where somebody can enter. Call it when the roads are final. */
export async function readParkFences(db: Database): Promise<number[][]> {
  const { parks } = JSON.parse(readFileSync(FILES.parkFences, 'utf8')) as {
    parks: readonly Park[]
  }
  const lines: number[][] = []
  for (const { ar, way, gaps = [] } of parks) {
    const circles = gaps.map(({ lon, lat, metres }) => {
      const { x, y } = lonLatToWorld({ lon, lat })
      return ` UNION ALL SELECT ST_Buffer(ST_Point(${x}, ${y}), ${metres}, 16)`
    })
    const pieces = await db.all<{ line: string }>(`WITH park AS (
        SELECT ST_Buffer(ST_MakePolygon(g), -${INSIDE}) AS g FROM ways WHERE id = ${way} AND ST_IsClosed(g)),
      taken AS (
        SELECT ST_Buffer(r.g, r.width / 2 + ${FREE.road}) AS g FROM roads r JOIN park p ON ST_Intersects(r.g, ST_Buffer(ST_ExteriorRing(p.g), 20)) WHERE r.level >= 0
        UNION ALL
        SELECT ST_Buffer(b.g, ${FREE.building}) FROM buildings b JOIN park p ON ST_Intersects(b.g, ST_ExteriorRing(p.g)) WHERE b.source = 'traced'${circles.join('')})
      SELECT ST_AsGeoJSON(ST_SimplifyPreserveTopology(part, 0.1)) AS line FROM (
        SELECT unnest(ST_Dump(ST_Difference(ST_ExteriorRing(p.g), (SELECT ST_Union_Agg(g) FROM taken)))).geom AS part FROM park p)
      WHERE ST_Length(part) > ${SHORTEST} ORDER BY ST_XMin(part), ST_YMin(part)`)
    if (pieces.length === 0) throw new Error(`The edge of ${ar} is not on the map any more`)
    for (const { line } of pieces)
      lines.push((JSON.parse(line) as { coordinates: number[][] }).coordinates.flat())
  }
  log(`drew ${lines.length} pieces of fence around ${parks.length} park`)
  return lines
}
