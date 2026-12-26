import { BOX, FILES } from '../config.ts'
import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'

const IN_BOX = `lat BETWEEN ${BOX.south} AND ${BOX.north} AND lon BETWEEN ${BOX.west} AND ${BOX.east}`

/**
 * Cuts greater Baghdad out of the Iraq map file and converts it to world metres.
 * Creates the tables ways, points and members.
 *
 * Border lines often have no tags of their own, and rivers continue outside the box.
 * So we keep every line that belongs to a shape we need, with all of its points.
 */
export async function extract(db: Database): Promise<void> {
  const source = `ST_ReadOSM('${FILES.pbf}')`
  await db.run(
    `CREATE OR REPLACE TEMP TABLE raw_ways AS SELECT id, tags, refs FROM ${source} WHERE kind = 'way' AND len(refs) > 1`,
  )
  await db.run(
    `CREATE OR REPLACE TEMP TABLE box_nodes AS SELECT id FROM ${source} WHERE kind = 'node' AND ${IN_BOX}`,
  )
  await db.run(`CREATE OR REPLACE TEMP TABLE box_ways AS
    SELECT DISTINCT w.id FROM (SELECT id, unnest(refs) AS ref FROM raw_ways) w SEMI JOIN box_nodes b ON b.id = w.ref`)
  log('found every line inside the box')

  await db.run(`CREATE OR REPLACE TEMP TABLE raw_members AS
    SELECT id, tags, unnest(refs) AS ref, unnest(ref_roles)::VARCHAR AS role, unnest(ref_types)::VARCHAR AS type
    FROM ${source} WHERE kind = 'relation' AND (
      (tags['type'] = 'multipolygon' AND (
        tags['natural'] IS NOT NULL OR tags['water'] IS NOT NULL OR tags['landuse'] IS NOT NULL
        OR tags['leisure'] IS NOT NULL OR tags['building'] IS NOT NULL OR tags['military'] IS NOT NULL))
      OR (tags['boundary'] = 'administrative' AND tags['admin_level'] = '8'))`)
  await db.run(`CREATE OR REPLACE TABLE members AS SELECT * FROM raw_members
    WHERE type = 'way' AND id IN (SELECT m.id FROM raw_members m SEMI JOIN box_ways b ON b.id = m.ref)`)
  await db.run(`CREATE OR REPLACE TEMP TABLE way_points AS
    WITH wanted AS (SELECT id FROM box_ways UNION SELECT ref FROM members)
    SELECT w.id, u.ref, u.pos FROM (SELECT * FROM raw_ways SEMI JOIN wanted USING (id)) w,
      LATERAL unnest(w.refs) WITH ORDINALITY AS u(ref, pos)`)
  await db.run(`CREATE OR REPLACE TEMP TABLE nodes AS
    SELECT n.id, n.lon, n.lat FROM (SELECT id, lon, lat FROM ${source} WHERE kind = 'node') n SEMI JOIN way_points p ON p.ref = n.id`)
  await db.run(`CREATE OR REPLACE TABLE ways AS
    WITH lines AS (
      SELECT p.id, ST_MakeLine(list(ST_Point(n.lon, n.lat) ORDER BY p.pos)) AS g
      FROM way_points p JOIN nodes n ON n.id = p.ref GROUP BY p.id HAVING count(*) > 1)
    SELECT w.id, w.tags, w.refs, to_world(l.g) AS g FROM raw_ways w JOIN lines l USING (id)`)
  await db.run(`CREATE OR REPLACE TABLE points AS
    SELECT id, tags, to_world(ST_Point(lon, lat)) AS g FROM ${source} WHERE kind = 'node' AND cardinality(tags) > 0 AND ${IN_BOX}`)

  const [count] = await db.all<{ ways: string; points: string }>(
    'SELECT (SELECT count(*) FROM ways) AS ways, (SELECT count(*) FROM points) AS points',
  )
  log(`extracted ${count?.ways} lines and ${count?.points} points`)
}
