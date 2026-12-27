import { PROMENADE } from '../../src/config/promenade.ts'
import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'
import { toMiddle } from '../lib/middle.ts'

/** Pieces of the same street this close to the tram belong to it, although the track ends a little earlier. */
const SAME_STREET = 45
/** Metres between the track and the line of its street on the map. */
const TRACK_REACH = 2
const HOUSES = 18
const ROUGHNESS = 0.02

const ringOf = (shape: string): number[] =>
  ((JSON.parse(shape) as { coordinates: number[][][] }).coordinates[0] ?? []).slice(0, -1).flat()

/**
 * Finds the streets where people walk and a tram runs between them, and turns them into promenades: paved from house to
 * house, with the line of the street in its real middle. Today that is شارع الرشيد from ساحة الرصافي to ساحة الميدان.
 *
 * Creates the table tracks and changes the table roads. Running it again changes nothing.
 */
export async function promenade(db: Database): Promise<void> {
  await db.run(
    `CREATE OR REPLACE TEMP TABLE trams AS SELECT id, g FROM ways WHERE tags['railway'] = 'tram'`,
  )
  await db.run(`CREATE OR REPLACE TEMP TABLE promenades AS
    WITH walked AS (SELECT * FROM roads WHERE level = 0 AND kind IN ('pedestrian', 'promenade')),
    railed AS (SELECT DISTINCT w.id, w.ar, w.g FROM walked w JOIN trams t
      ON ST_Length(ST_Intersection(w.g, ST_Buffer(t.g, ${TRACK_REACH}))) > ST_Length(w.g) * 0.5)
    SELECT DISTINCT w.id FROM walked w JOIN railed r ON w.id = r.id OR (w.ar <> '' AND w.ar = r.ar AND ST_DWithin(w.g, r.g, ${SAME_STREET}))`)
  const streets = await db.all<{ id: string; line: string }>(
    'SELECT r.id::VARCHAR AS id, ST_AsGeoJSON(r.g) AS line FROM roads r JOIN promenades p USING (id) ORDER BY r.id',
  )
  for (const { id, line } of streets) {
    const houses = await db.all<{
      shape: string
    }>(`SELECT ST_AsGeoJSON(b.g) AS shape FROM buildings b
      JOIN roads r ON r.id = ${id} AND ST_DWithin(b.g, r.g, ${HOUSES}) WHERE ST_GeometryType(b.g) = 'POLYGON' ORDER BY b.id`)
    const { points, between } = toMiddle(
      (JSON.parse(line) as { coordinates: number[][] }).coordinates.flat(),
      houses.map(({ shape }) => ringOf(shape)),
    )
    const text = Array.from({ length: points.length / 2 }, (_, i) =>
      points.slice(i * 2, i * 2 + 2).join(' '),
    )
    const width = Math.min(PROMENADE.width, between - PROMENADE.pavement * 2)
    await db.run(`UPDATE roads SET kind = 'promenade', width = ${width},
      g = ST_Simplify(ST_GeomFromText('LINESTRING(${text.join(', ')})'), ${ROUGHNESS}) WHERE id = ${id}`)
    log(`promenade ${id}: ${width.toFixed(1)} m wide, ${between.toFixed(1)} m between the houses`)
  }
  // The rails lie in the middle of the street, from one buffer stop to the other.
  await db.run(`CREATE OR REPLACE TABLE tracks AS SELECT t.id, ST_LineSubstring(r.g, least(a, b), greatest(a, b)) AS g
    FROM (SELECT t.id, r.id AS road, ST_LineLocatePoint(r.g, ST_StartPoint(t.g)) AS a, ST_LineLocatePoint(r.g, ST_EndPoint(t.g)) AS b
      FROM trams t JOIN roads r ON r.kind = 'promenade' AND ST_DWithin(t.g, r.g, ${TRACK_REACH * 2})) t
    JOIN roads r ON r.id = t.road WHERE abs(a - b) > 0.02`)
  const [track] = await db.all<{ n: number; metres: number }>(
    'SELECT count(*)::INT AS n, coalesce(sum(ST_Length(g)), 0)::INT AS metres FROM tracks',
  )
  log(`${streets.length} promenades, ${track?.metres} m of tram track`)
}
