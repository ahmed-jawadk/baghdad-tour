// Lists each OSM neighbourhood boundary (admin_level 8): is the outline closed, where is it, and how many streets and buildings it holds.
import { DuckDBInstance } from '@duckdb/node-api'
import { fileURLToPath } from 'node:url'
const at = (p) => fileURLToPath(new URL('../../data/sources/' + p, import.meta.url)).replaceAll('\\', '/')
const db = await (await DuckDBInstance.create()).connect()
await db.run('INSTALL spatial; LOAD spatial; SET geometry_always_xy = true;')
await db.run(`CREATE TABLE edges AS SELECT r.id, any_value(r.tags['name']) AS name, any_value(r.tags['name:en']) AS en, len(any_value(r.refs)) AS members, count(*) AS found,
  ST_Polygonize(list(ST_MakeLine(list_transform(w.coords, lambda c: ST_Point(c[1], c[2]))))) AS g
  FROM '${at('osm/osm-relations.parquet')}' r, LATERAL unnest(r.refs) u(ref) JOIN '${at('osm/osm-ways.parquet')}' w ON w.id = u.ref
  WHERE r.tags['boundary']='administrative' AND r.tags['admin_level']='8' AND len(w.coords) > 1 GROUP BY r.id`)
const rows = (await db.runAndReadAll(`SELECT name, en, ST_IsEmpty(g) AS open, round(ST_Area_Spheroid(ST_CollectionExtract(g,3))/1e6,2) AS km2,
  round(ST_Y(ST_Centroid(g)),4) AS lat, round(ST_X(ST_Centroid(g)),4) AS lon, round(ST_XMin(g),4) w, round(ST_YMin(g),4) s, round(ST_XMax(g),4) e, round(ST_YMax(g),4) n FROM edges ORDER BY name`)).getRowObjectsJson()
console.log('total', rows.length, 'closed', rows.filter((r) => !r.open).length, 'km2', rows.reduce((a, r) => a + (r.km2 ?? 0), 0).toFixed(0))
console.log('not closed:', rows.filter((r) => r.open).map((r) => r.name).join('، '))
console.log(rows.filter((r) => /القاهرة|السعدون|المتنبي|الصدر|تونس|المغرب/.test(r.name)))
