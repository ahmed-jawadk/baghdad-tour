import { PAVEMENT_WIDTH } from '../../src/config/city.ts'
import type { Coordinates } from '../../src/shared/tile.ts'
import { tileKey } from '../../src/shared/tile.ts'
import type { Database } from '../lib/db.ts'
import type { RaisedLine } from '../lib/elevation.ts'

/** Roads this far outside a tile can still have a pavement, or cut one open, inside it. In metres. */
const NEIGHBOURS = 25
/** Corners closer than this to a straight line are left out. In metres. */
const ROUGHNESS = 0.12
const WITH_PAVEMENT = `('street', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway')`

/** Metres. A street this little above or below the ground still has its pavement. */
const LOW = 0.12

/** The parts of a road that are clearly higher or lower than the ground, as text for the database. */
function slopesOf({ points, heights }: RaisedLine): string[] {
  const parts: string[][] = [[]]
  heights.forEach((height, i) => {
    const near = [heights[i - 1], height, heights[i + 1]].some((h) => Math.abs(h ?? 0) > LOW)
    if (near) parts.at(-1)?.push(`${points[i * 2]} ${points[i * 2 + 1]}`)
    else parts.push([])
  })
  return parts.filter((part) => part.length > 1).map((part) => part.join(', '))
}

/**
 * Raised pavements beside every street, as shapes. The road surface is cut out of them, so junctions and driveways
 * are open and corners are round. It happens here because only the whole map knows which roads meet behind a tile border.
 *
 * Where a road is a ramp, it has no pavement.
 */
export async function readPavements(
  db: Database,
  raised: ReadonlyMap<string, RaisedLine>,
): Promise<Map<string, Coordinates[][]>> {
  await db.run('CREATE OR REPLACE TEMP TABLE slopes (id BIGINT, g GEOMETRY)')
  const slopes = [...raised].flatMap(([id, line]) =>
    slopesOf(line).map((points) => `(${id}, ST_GeomFromText('LINESTRING(${points})'))`),
  )
  for (let i = 0; i < slopes.length; i += 1000)
    await db.run(`INSERT INTO slopes VALUES ${slopes.slice(i, i + 1000).join(', ')}`)
  const rows = await db.all<{ tx: number; ty: number; shape: string }>(`WITH near AS (
      SELECT t.tx, t.ty, t.g AS tile, r.id, r.g, r.width, r.kind, r.level FROM grid t
      JOIN roads r ON r.level >= 0 AND r.kind <> 'path' AND ST_DWithin(t.g, r.g, ${NEIGHBOURS})),
    free AS (SELECT tx, ty, ST_Buffer(g, width / 2, 3) AS g FROM near
      UNION ALL SELECT t.tx, t.ty, ST_Buffer(s.g, r.width / 2 + ${PAVEMENT_WIDTH + 0.3}, 3) FROM grid t
      JOIN slopes s ON ST_DWithin(t.g, s.g, ${NEIGHBOURS}) JOIN roads r USING (id)),
    asphalt AS (SELECT tx, ty, ST_Union_Agg(g) AS g FROM free GROUP BY tx, ty),
    strips AS (SELECT tx, ty, any_value(tile) AS tile, ST_Union_Agg(ST_Buffer(g, width / 2 + ${PAVEMENT_WIDTH}, 3)) AS g
      FROM near WHERE level = 0 AND kind IN ${WITH_PAVEMENT}
      GROUP BY tx, ty),
    parts AS (SELECT tx, ty, unnest(ST_Dump(ST_SimplifyPreserveTopology(ST_Intersection(ST_Difference(s.g, a.g), s.tile), ${ROUGHNESS}))).geom AS part
      FROM strips s JOIN asphalt a USING (tx, ty))
    SELECT tx::INT AS tx, ty::INT AS ty, ST_AsGeoJSON(part) AS shape FROM parts
    WHERE ST_GeometryType(part) = 'POLYGON' AND ST_Area(part) > 1.5 ORDER BY tx, ty, ST_XMin(part), ST_YMin(part)`)
  const pavements = new Map<string, Coordinates[][]>()
  for (const { tx, ty, shape } of rows) {
    const { coordinates } = JSON.parse(shape) as { coordinates: number[][][] }
    const key = tileKey(tx, ty)
    const list = pavements.get(key) ?? []
    list.push(coordinates.map((ring) => ring.slice(0, -1).flat()))
    pavements.set(key, list)
  }
  return pavements
}
