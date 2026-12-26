import { writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { Worker } from 'node:worker_threads'
import { FILES } from '../config.ts'
import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'
import type { Piece } from '../lib/plot-worker.ts'

/** Space between the road edge and the first wall, in metres. */
const PAVEMENT = `CASE kind WHEN 'motorway' THEN 6 WHEN 'trunk' THEN 4 WHEN 'primary' THEN 4 WHEN 'secondary' THEN 3
  WHEN 'tertiary' THEN 2.2 WHEN 'street' THEN 1.2 WHEN 'pedestrian' THEN 0.5 ELSE 0.3 END`

/** Blocks larger than this are farms, campuses and airfields, where gaps between buildings are real. */
const LARGEST_PLOT_BLOCK = 60_000
/** At this share of hand-drawn buildings, a block counts as mapped by people. */
const TRACED_SHARE = 0.55
/** A plot stays empty land when detected buildings cover less of it than this. */
const LEAST_COVER = 0.14
/** Detected shapes above this size are halls, schools or warehouses, so we keep their real outline. */
export const LARGE_DETECTED = 550

/** Canopies and other things that are not walls. */
const NOT_BUILDINGS = `('no', 'roof', 'carport', 'greenhouse', 'ruins', 'construction', 'static_caravan', 'bridge')`

/** Runs the plot maker on several processor cores and returns the number of plots. */
async function dividePieces(pieces: readonly Piece[], file: string): Promise<number> {
  const count = Math.max(1, Math.min(8, availableParallelism() - 4))
  const parts = await Promise.all(
    Array.from(
      { length: count },
      (_, i) =>
        new Promise<string>((resolve, reject) => {
          const worker = new Worker(new URL('../lib/plot-worker.ts', import.meta.url), {
            workerData: pieces.filter((__, index) => index % count === i),
          })
          worker.once('message', resolve)
          worker.once('error', reject)
        }),
    ),
  )
  const text = parts.join('')
  writeFileSync(file, text)
  return text.split('\n').length - 1
}

/** Creates the tables traced, detected, obstacles, block_plan and built_plots. */
export async function blocks(db: Database): Promise<void> {
  await db.run(`CREATE OR REPLACE TABLE traced AS SELECT row_number() OVER () AS id, * FROM (
      SELECT tags, ST_MakeValid(ST_MakePolygon(g)) AS g FROM ways WHERE tags['building'] IS NOT NULL AND ST_IsClosed(g) AND ST_NPoints(g) > 3
      UNION ALL
      SELECT any_value(m.tags), ST_BuildArea(ST_Collect(list(w.g))) FROM (SELECT DISTINCT id, tags, ref FROM members WHERE tags['building'] IS NOT NULL) m
        JOIN ways w ON w.id = m.ref GROUP BY m.id)
    WHERE tags['building'] NOT IN ${NOT_BUILDINGS} AND ST_GeometryType(g) = 'POLYGON' AND ST_Area(g) > 4`)
  await db.run(`CREATE OR REPLACE TABLE detected AS SELECT row_number() OVER () AS id, d.g, ST_Area(d.g) AS area, ST_Centroid(d.g) AS centre
    FROM (SELECT to_world(geometry) AS g FROM '${FILES.detected}' WHERE dataset <> 'OpenStreetMap') d
    JOIN (SELECT ST_Simplify(g, 25) AS g FROM city) c ON ST_Intersects(c.g, d.g) WHERE ST_GeometryType(d.g) = 'POLYGON' AND ST_Area(d.g) > 12`)
  log('loaded drawn and detected buildings')

  // A block is a piece of land with streets on all sides.
  await db.run(`CREATE OR REPLACE TEMP TABLE ground AS SELECT row_number() OVER () AS id, r.kind, r.g, ST_Buffer(r.g, r.width / 2 + ${PAVEMENT}, 2) AS strip
    FROM roads r JOIN city c ON ST_Intersects(c.g, r.g) WHERE r.level = 0`)
  await db.run(`CREATE OR REPLACE TEMP TABLE faces AS SELECT row_number() OVER () AS id, g, ST_Area(g) AS area FROM (
    SELECT unnest(ST_Dump(ST_Polygonize([ST_Node(ST_Collect(list(g)))]))).geom AS g FROM ground) WHERE ST_Area(g) > 60`)
  log('found the street blocks')
  await db.run(`CREATE OR REPLACE TABLE obstacles AS
    SELECT strip AS g FROM ground UNION ALL SELECT g FROM areas WHERE kind IN ('water', 'park', 'plaza', 'sport', 'grove')`)
  await db.run(`CREATE OR REPLACE TEMP TABLE land AS SELECT f.id, ST_Difference(any_value(f.g), ST_Union_Agg(o.g)) AS g
    FROM faces f JOIN obstacles o ON ST_Intersects(f.g, o.g) WHERE f.area <= ${LARGEST_PLOT_BLOCK} GROUP BY f.id`)
  await db.run(
    `CREATE OR REPLACE TEMP TABLE blocks AS SELECT row_number() OVER () AS id, * FROM (SELECT unnest(ST_Dump(g)).geom AS g FROM land) WHERE ST_Area(g) > 40`,
  )
  log('cut roads, water and parks out of the blocks')

  await db.run(`CREATE OR REPLACE TEMP TABLE block_traced AS SELECT b.id, sum(ST_Area(t.g)) AS area, ST_Union_Agg(ST_Buffer(t.g, 0.4, 1)) AS g
    FROM blocks b JOIN traced t ON ST_Contains(b.g, ST_PointOnSurface(t.g)) GROUP BY b.id`)
  await db.run(`CREATE OR REPLACE TEMP TABLE block_detected AS SELECT b.id, sum(d.area) AS area, count(*)::INT AS n,
      ST_Union_Agg(ST_Buffer(d.g, 0.4, 1)) FILTER (d.area > ${LARGE_DETECTED}) AS large
    FROM blocks b JOIN detected d ON ST_Contains(b.g, d.centre) GROUP BY b.id`)
  await db.run(`CREATE OR REPLACE TABLE block_plan AS SELECT b.id, b.g, coalesce(t.area, 0) AS traced, coalesce(d.area, 0) AS detected, coalesce(d.n, 0) AS n, t.g AS traced_g, d.large,
      CASE WHEN coalesce(t.area, 0) > 0 AND t.area >= ${TRACED_SHARE} * (t.area + coalesce(d.area, 0)) THEN 'traced' WHEN coalesce(d.n, 0) = 0 THEN 'empty' ELSE 'plots' END AS plan
    FROM blocks b LEFT JOIN block_traced t USING (id) LEFT JOIN block_detected d USING (id)`)
  const pieces = await db.all<Piece>(`
    SELECT ST_Area(g) AS area, n, ST_AsGeoJSON(unnest(ST_Dump(free)).geom) AS shape FROM (
      SELECT id, g, n, ST_Difference(ST_Difference(g, coalesce(traced_g, ST_GeomFromText('POLYGON EMPTY'))), coalesce(large, ST_GeomFromText('POLYGON EMPTY'))) AS free
      FROM block_plan WHERE plan = 'plots')`)
  log(`dividing ${pieces.length} pieces of land into plots`)

  const file = `${FILES.work}plots.csv`
  const made = await dividePieces(pieces, file)
  log(`made ${made} plots`)

  await db.run(`CREATE OR REPLACE TEMP TABLE plots AS SELECT row_number() OVER () AS id, ST_MakeValid(ST_GeomFromText(line)) AS g
    FROM read_csv('${file}', header = false, columns = {'line': 'VARCHAR'}, delim = '\\t', quote = '')`)
  await db.run(`CREATE OR REPLACE TABLE built_plots AS SELECT p.id, any_value(p.g) AS g FROM plots p JOIN detected d ON ST_Intersects(p.g, d.g)
    WHERE ST_GeometryType(p.g) = 'POLYGON' GROUP BY p.id HAVING sum(ST_Area(ST_Intersection(p.g, d.g))) >= ${LEAST_COVER} * ST_Area(any_value(p.g))`)
  log('removed empty plots')
}
