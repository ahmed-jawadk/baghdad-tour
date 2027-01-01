import { beside, ribbon } from '../../src/engine/city/build/ribbon.ts'
import type { Coordinates } from '../../src/shared/tile.ts'
import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'
import type { Clearing } from './landmarks.ts'

/** Metres. Two directions of a street further apart than this have something else between them. */
const WIDEST = 14
/** Metres. A narrower strip stays a part of the pavement. */
const NARROWEST = 1.1
/** How exactly two directions must be opposite: the cosine of the angle between them. */
const OPPOSITE = -0.85
/** Square metres. A larger roundabout is a park with streets inside. */
const LARGEST_ROUNDABOUT = 7000
/** Square metres. A compact piece below this lies in the middle of a junction, where people drive. */
const JUNCTION = { area: 170, round: 0.45 } as const
const SMALLEST = 8
/** Metres around a tile, so that a strip is judged as a whole and not by the piece inside one tile. */
const AROUND = 14
const ROUGHNESS = 0.12
const ROWS_AT_ONCE = 2000

const polygon = (points: readonly (readonly [number, number])[]): string =>
  `POLYGON((${[...points, points[0] ?? [0, 0]].map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(', ')}))`

const ringText = (ring: Coordinates): string =>
  polygon(
    Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2] ?? 0, ring[i * 2 + 1] ?? 0]),
  )

/**
 * Creates the table medians: the raised strips between the two directions of a main street, and the middle of
 * roundabouts. The map draws both directions as lines and leaves the strip out.
 *
 * Iraq drives on the right, so the strip lies to the left of both. Where the left side of one street covers the left
 * side of another one that runs the opposite way, there is a strip. Needs the table asphalt: see pavements.ts.
 */
export async function findMedians(db: Database, clearings: readonly Clearing[]): Promise<void> {
  const streets = await db.all<{ id: string; width: number; line: string }>(
    `SELECT id::VARCHAR AS id, width, ST_AsGeoJSON(g) AS line FROM roads
     WHERE level = 0 AND oneway AND NOT link AND kind IN ('motorway', 'trunk', 'primary', 'secondary', 'tertiary')`,
  )
  const sides = streets.flatMap(({ id, width, line }) => {
    const points = (JSON.parse(line) as { coordinates: number[][] }).coordinates.flat()
    const stops = ribbon(points, null)
    return stops.slice(1).flatMap((to, i) => {
      const from = stops[i]
      if (!from) return []
      const length = to.along - from.along
      const reach = width / 2 + WIDEST
      const shape = polygon([
        [from.x, from.y],
        [to.x, to.y],
        beside(to, reach),
        beside(from, reach),
      ])
      const direction = `${(to.x - from.x) / length}, ${(to.y - from.y) / length}`
      return [`(${id}, ${direction}, ST_GeomFromText('${shape}'))`]
    })
  })
  await db.run(
    'CREATE OR REPLACE TEMP TABLE left_sides (road BIGINT, dx DOUBLE, dy DOUBLE, g GEOMETRY)',
  )
  for (let i = 0; i < sides.length; i += ROWS_AT_ONCE)
    await db.run(`INSERT INTO left_sides VALUES ${sides.slice(i, i + ROWS_AT_ONCE).join(', ')}`)
  // In a sharp bend a side can fold over itself.
  await db.run('UPDATE left_sides SET g = ST_MakeValid(g) WHERE NOT ST_IsValid(g)')
  // With only one condition, the database finds the pairs with its map index. A second one would make it compare all.
  await db.run(`CREATE OR REPLACE TEMP TABLE crossing AS SELECT a.g AS a, b.g AS b, a.road AS road, b.road AS other,
      a.dx * b.dx + a.dy * b.dy AS turned FROM left_sides a JOIN left_sides b ON ST_Intersects(a.g, b.g)`)
  await db.run(`CREATE OR REPLACE TEMP TABLE between AS
    SELECT g FROM (SELECT ST_Intersection(a, b) AS g FROM crossing WHERE road < other AND turned < ${OPPOSITE}) WHERE ST_Area(g) > 0.5
    UNION ALL SELECT g FROM (SELECT ST_MakePolygon(g) AS g FROM ways WHERE tags['junction'] IN ('roundabout', 'circular')
      AND tags['highway'] IS NOT NULL AND ST_IsClosed(g) AND ST_NPoints(g) > 3) WHERE ST_Area(g) < ${LARGEST_ROUNDABOUT}`)

  await db.run('CREATE OR REPLACE TEMP TABLE taken (g GEOMETRY)')
  const rings = clearings.map(({ ring }) => `(ST_GeomFromText('${ringText(ring)}'))`)
  if (rings.length > 0) await db.run(`INSERT INTO taken VALUES ${rings.join(', ')}`)
  await db.run(`INSERT INTO taken SELECT g FROM areas WHERE kind IN ('plaza', 'water', 'sport')
    UNION ALL SELECT g FROM landmark_squares`)
  await db.run(`INSERT INTO taken SELECT ST_Buffer(g, 0.6, 1) FROM buildings WHERE height IS DISTINCT FROM 0 AND id IN
    (SELECT b.id FROM buildings b JOIN between s ON ST_Intersects(b.g, s.g))`)

  await db.run(`CREATE OR REPLACE TABLE medians AS WITH
    whole AS (SELECT t.tx, t.ty, ST_Intersection(ST_Union_Agg(s.g), ST_Buffer(any_value(t.g), ${AROUND}, 1)) AS g
      FROM grid t JOIN between s ON ST_DWithin(t.g, s.g, ${AROUND}) GROUP BY t.tx, t.ty),
    blocked AS (SELECT w.tx, w.ty, ST_Union_Agg(k.g) AS g FROM whole w JOIN taken k ON ST_Intersects(w.g, k.g) GROUP BY w.tx, w.ty),
    free AS (SELECT w.tx, w.ty, ST_Difference(ST_Difference(w.g, a.g), coalesce(b.g, ST_GeomFromText('POLYGON EMPTY'))) AS g
      FROM whole w JOIN asphalt a USING (tx, ty) LEFT JOIN blocked b USING (tx, ty)),
    pieces AS (SELECT tx, ty, unnest(ST_Dump(ST_Buffer(ST_Buffer(g, ${-NARROWEST / 2}, 2), ${NARROWEST / 2}, 2))).geom AS g FROM free),
    strips AS (SELECT * FROM pieces WHERE ST_Area(g) > ${SMALLEST}
      AND NOT (ST_Area(g) < ${JUNCTION.area} AND 4 * pi() * ST_Area(g) / ST_Perimeter(g) ^ 2 > ${JUNCTION.round})),
    cut AS (SELECT s.tx, s.ty, unnest(ST_Dump(ST_SimplifyPreserveTopology(ST_Intersection(s.g, t.g), ${ROUGHNESS}))).geom AS g
      FROM strips s JOIN grid t USING (tx, ty))
    SELECT tx, ty, g FROM cut WHERE ST_GeometryType(g) = 'POLYGON' AND ST_Area(g) > 1`)
  const [found] = await db.all<{ n: number; hectares: number }>(
    'SELECT count(*)::INT AS n, (sum(ST_Area(g)) / 10000)::INT AS hectares FROM medians',
  )
  log(`found ${found?.n} pieces of middle strip, ${found?.hectares} hectares`)
}
