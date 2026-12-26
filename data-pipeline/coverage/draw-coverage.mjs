// Draws OpenStreetMap buildings (blue) over Overture's machine-detected ones (orange) with streets, one SVG per area.
// Usage: node draw-coverage.mjs <output folder>
import { DuckDBInstance } from '@duckdb/node-api'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'
const at = (p) => fileURLToPath(new URL('../../data/sources/' + p, import.meta.url)).replaceAll('\\', '/')
const AREAS = { tahrir: [33.3278, 44.4087], mutanabbi: [33.3385, 44.391], qahira: [33.3807, 44.3961], sadr: [33.386, 44.459] }
const HALF = 350 // metres
const SIZE = 900 // pixels
const db = await (await DuckDBInstance.create()).connect()
await db.run('INSTALL spatial; LOAD spatial; SET geometry_always_xy = true;')
const ask = async (sql) => (await db.runAndReadAll(sql)).getRowObjectsJson()
for (const [name, [lat, lon]] of Object.entries(AREAS)) {
  const dLat = HALF / 111320, dLon = HALF / (111320 * Math.cos((lat * Math.PI) / 180))
  const px = ([x, y]) => `${(((x - lon + dLon) / (2 * dLon)) * SIZE).toFixed(1)},${(((lat + dLat - y) / (2 * dLat)) * SIZE).toFixed(1)}`
  const box = `ST_MakeEnvelope(${lon - dLon}, ${lat - dLat}, ${lon + dLon}, ${lat + dLat})`
  const buildings = await ask(`SELECT ST_AsGeoJSON(geometry) AS g, dataset FROM '${at('overture/baghdad-buildings.parquet')}' WHERE ST_Intersects(geometry, ${box})`)
  const roads = await ask(`SELECT coords, tags['name'] AS name, tags['highway'] AS kind FROM '${at('osm/osm-ways.parquet')}' WHERE tags['highway'] IS NOT NULL AND len(coords) > 1
    AND list_bool_or(list_transform(coords, lambda c: c[1] BETWEEN ${lon - dLon} AND ${lon + dLon} AND c[2] BETWEEN ${lat - dLat} AND ${lat + dLat}))`)
  const shape = ({ g, dataset }) => {
    const geo = JSON.parse(g)
    const rings = (geo.type === 'MultiPolygon' ? geo.coordinates.flat() : geo.coordinates).map((r) => 'M' + r.map(px).join('L') + 'Z').join('')
    return `<path d="${rings}" fill="${dataset === 'OpenStreetMap' ? '#2f6fb0' : '#e08a3c'}" stroke="#fff" stroke-width=".5"/>`
  }
  const line = ({ coords, name, kind }) => `<polyline points="${coords.map(px).join(' ')}" fill="none" stroke="${name ? '#333' : '#bbb'}" stroke-width="${/primary|trunk|motorway/.test(kind) ? 5 : 2}"/>`
  writeFileSync(`${process.argv[2]}/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}"><rect width="100%" height="100%" fill="#f6f1e7"/>${buildings.map(shape).join('')}${roads.map(line).join('')}</svg>`)
  console.log(name, buildings.length, 'buildings', roads.length, 'roads')
}
