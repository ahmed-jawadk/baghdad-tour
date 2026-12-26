// Cuts greater Baghdad out of the Geofabrik Iraq extract and saves it as two Parquet files:
// osm-ways.parquet (tagged ways with their point list) and osm-points.parquet (tagged nodes).
import { DuckDBInstance } from '@duckdb/node-api'
import { fileURLToPath } from 'node:url'

const BOX = { west: 44.18, south: 33.13, east: 44.62, north: 33.48 }
const at = (p) => fileURLToPath(new URL('../../data/sources/' + p, import.meta.url)).replaceAll('\\', '/')
const pbf = at('osm/iraq-latest.osm.pbf')

const db = await (await DuckDBInstance.create(':memory:', { memory_limit: '6GB', threads: '6' })).connect()
await db.run('INSTALL spatial; LOAD spatial;')
await db.run(`CREATE TABLE nodes AS SELECT id, lat, lon, tags FROM ST_ReadOSM('${pbf}')
  WHERE kind='node' AND lat BETWEEN ${BOX.south} AND ${BOX.north} AND lon BETWEEN ${BOX.west} AND ${BOX.east}`)
await db.run(`CREATE TABLE ways AS SELECT id, tags, refs FROM ST_ReadOSM('${pbf}') WHERE kind='way' AND tags IS NOT NULL`)
await db.run(`COPY (
  WITH points AS (SELECT w.id, u.ref, u.pos FROM ways w, LATERAL unnest(w.refs) WITH ORDINALITY AS u(ref, pos)),
  lines AS (SELECT p.id, list([n.lon, n.lat] ORDER BY p.pos) AS coords FROM points p JOIN nodes n ON n.id = p.ref GROUP BY p.id)
  SELECT w.id, w.tags, l.coords, w.refs FROM ways w JOIN lines l USING (id)
) TO '${at('osm/osm-ways.parquet')}' (FORMAT parquet, COMPRESSION zstd)`)
await db.run(`COPY (SELECT * FROM nodes WHERE tags IS NOT NULL AND cardinality(tags) > 0) TO '${at('osm/osm-points.parquet')}' (FORMAT parquet, COMPRESSION zstd)`)
await db.run(`COPY (SELECT id, tags, refs, ref_roles, ref_types FROM ST_ReadOSM('${pbf}') WHERE kind='relation' AND tags IS NOT NULL) TO '${at('osm/osm-relations.parquet')}' (FORMAT parquet, COMPRESSION zstd)`)
for (const f of ['ways', 'points', 'relations']) console.log(f, (await db.runAndReadAll(`SELECT count(*)::INT n FROM '${at(`osm/osm-${f}.parquet`)}'`)).getRowObjects()[0].n)
