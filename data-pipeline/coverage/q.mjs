// Ad-hoc query helper: node q.mjs "SQL". Table names: ways, points, relations.
import { DuckDBInstance } from '@duckdb/node-api'
import { fileURLToPath } from 'node:url'
const at = (p) => fileURLToPath(new URL('../../data/sources/' + p, import.meta.url)).replaceAll('\\', '/')
const db = await (await DuckDBInstance.create()).connect()
await db.run('INSTALL spatial; LOAD spatial;')
for (const t of ['ways', 'points', 'relations']) await db.run(`CREATE VIEW ${t} AS SELECT * FROM '${at(`osm/osm-${t}.parquet`)}'`)
for (const sql of process.argv.slice(2)) {
  const rows = (await db.runAndReadAll(sql)).getRowObjectsJson()
  for (const r of rows) console.log(Object.values(r).map((v) => (typeof v === 'object' ? JSON.stringify(v) : v)).join(' | '))
  console.log('---')
}
