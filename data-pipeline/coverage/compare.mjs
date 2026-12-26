// Compares OpenStreetMap and Overture building coverage, plus street naming, in sample areas.
// Usage: node compare.mjs   (needs fetch-overture.mjs and extract-osm.mjs to have run)
import { DuckDBInstance } from '@duckdb/node-api'
import { fileURLToPath } from 'node:url'

const at = (p) => fileURLToPath(new URL('../../data/sources/' + p, import.meta.url)).replaceAll('\\', '/')
// Roughly 1.5 x 1.5 km around each centre [name, lat, lon]
const AREAS = [
  ['Tahrir Square', 33.3278, 44.4087], ['Al-Mutanabbi / Al-Rashid', 33.3385, 44.391], ['Hayy Al-Qahira', 33.3807, 44.3961],
  ['Karrada', 33.303, 44.425], ['Sadr City', 33.386, 44.459], ['Kadhimiya', 33.3805, 44.338], ['Mansour', 33.316, 44.35],
  ['Dora', 33.249, 44.4], ['New Baghdad', 33.313, 44.503],
]
const H = 0.00675, W = 0.0081
const db = await (await DuckDBInstance.create()).connect()
await db.run('INSTALL spatial; LOAD spatial; SET geometry_always_xy = true;')
await db.run(`CREATE TABLE osm_b AS SELECT coords[1][1] AS x, coords[1][2] AS y, tags FROM '${at('osm/osm-ways.parquet')}' WHERE tags['building'] IS NOT NULL`)
await db.run(`CREATE TABLE roads AS SELECT coords[1][1] AS x, coords[1][2] AS y, tags FROM '${at('osm/osm-ways.parquet')}'
  WHERE tags['highway'] IN ('motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street','service','pedestrian','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link')`)
await db.run(`CREATE TABLE ov AS SELECT ST_X(ST_Centroid(geometry)) AS x, ST_Y(ST_Centroid(geometry)) AS y, ST_Area_Spheroid(geometry) AS area, height, num_floors, dataset FROM '${at('overture/baghdad-buildings.parquet')}'`)
const ask = async (sql) => (await db.runAndReadAll(sql)).getRowObjectsJson()
const rows = []
for (const [name, lat, lon] of [...AREAS, ['WHOLE BOX', null, null]]) {
  const where = lat ? `x BETWEEN ${lon - W} AND ${lon + W} AND y BETWEEN ${lat - H} AND ${lat + H}` : 'true'
  const [o] = await ask(`SELECT count(*)::INT n, count(tags['building:levels'])::INT lv, count(tags['height'])::INT h FROM osm_b WHERE ${where}`)
  const [v] = await ask(`SELECT count(*)::INT n, count(height)::INT h, count(num_floors)::INT f, sum((dataset='OpenStreetMap')::INT)::INT osm, sum((dataset LIKE 'Microsoft%')::INT)::INT ms, sum((dataset LIKE 'Google%')::INT)::INT g, round(median(area))::INT med FROM ov WHERE ${where}`)
  const [r] = await ask(`SELECT count(*)::INT n, count(tags['name'])::INT nm, count(tags['name:en'])::INT en, count(tags['oneway'])::INT ow FROM roads WHERE ${where}`)
  rows.push({ area: name, osm: o.n, osmLevels: o.lv, overture: v.n, ovFromOsm: v.osm, ovMicrosoft: v.ms, ovGoogle: v.g, ovHeight: v.h, ovFloors: v.f, medianM2: v.med, roads: r.n, named: r.nm, nameEn: r.en, oneway: r.ow })
}
console.table(rows)
