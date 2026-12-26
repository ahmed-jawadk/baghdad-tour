// Downloads Overture buildings for greater Baghdad into data/sources/overture/.
// The STAC index tells us which Parquet parts overlap the box, so we avoid scanning the whole planet.
import { DuckDBInstance } from '@duckdb/node-api'
import { fileURLToPath } from 'node:url'

const RELEASE = '2026-12-16.0'
const BOX = { west: 44.18, south: 33.13, east: 44.62, north: 33.48 }
const out = fileURLToPath(new URL('../../data/sources/overture/baghdad-buildings.parquet', import.meta.url)).replaceAll('\\', '/')

const getJson = async (url) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  return response.json()
}

const base = `https://stac.overturemaps.org/${RELEASE}/buildings/building/`
const collection = await getJson(base + 'collection.json')
const itemUrls = collection.links.filter((l) => l.rel === 'item').map((l) => new URL(l.href, base).href)
const items = []
for (let i = 0; i < itemUrls.length; i += 40) items.push(...(await Promise.all(itemUrls.slice(i, i + 40).map(getJson))))
const hits = items.filter(({ bbox: [w, s, e, n] }) => w < BOX.east && e > BOX.west && s < BOX.north && n > BOX.south)
const files = hits.map((item) => Object.values(item.assets).map((a) => a.alternate?.s3?.href ?? a.href).find((h) => h.includes('.parquet')))
console.log(`${items.length} parts, ${files.length} overlap Baghdad`, files)

const db = await (await DuckDBInstance.create()).connect()
await db.run("INSTALL spatial; LOAD spatial; INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
await db.run(`COPY (
  SELECT id, geometry, names.primary AS name, height, num_floors, subtype, class, sources[1].dataset AS dataset
  FROM read_parquet([${files.map((f) => `'${f}'`).join(',')}])
  WHERE bbox.xmin < ${BOX.east} AND bbox.xmax > ${BOX.west} AND bbox.ymin < ${BOX.north} AND bbox.ymax > ${BOX.south}
) TO '${out}' (FORMAT parquet, COMPRESSION zstd)`)
const rows = await db.runAndReadAll(`SELECT count(*)::INT AS n FROM '${out}'`)
console.log('buildings saved:', rows.getRowObjects()[0].n)
