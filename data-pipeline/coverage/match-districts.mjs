// Matches the 15 municipalities' neighbourhood names to OSM admin_level 8 outlines, and finds the neighbourhood under each candidate starting place.
import { DuckDBInstance } from '@duckdb/node-api'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
const at = (p) => fileURLToPath(new URL('../../data/' + p, import.meta.url)).replaceAll('\\', '/')
const { municipalities } = JSON.parse(readFileSync(at('reference/municipalities.json'), 'utf8'))
const norm = (s) => s.replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^حي /, '').replace(/^ال/, '').replace(/^ابي/, 'ابو').replace(/\s+/g, '')
const db = await (await DuckDBInstance.create()).connect()
await db.run('INSTALL spatial; LOAD spatial; SET geometry_always_xy = true;')
await db.run(`CREATE TABLE hoods AS SELECT r.id, any_value(r.tags['name']) AS name, ST_CollectionExtract(ST_Polygonize(list(ST_MakeLine(list_transform(w.coords, lambda c: ST_Point(c[1], c[2]))))), 3) AS g
  FROM '${at('sources/osm/osm-relations.parquet')}' r, LATERAL unnest(r.refs) u(ref) JOIN '${at('sources/osm/osm-ways.parquet')}' w ON w.id = u.ref
  WHERE r.tags['boundary']='administrative' AND r.tags['admin_level']='8' AND len(w.coords) > 1 GROUP BY r.id`)
const ask = async (sql) => (await db.runAndReadAll(sql)).getRowObjectsJson()
const osm = await ask('SELECT name, ST_IsEmpty(g) AS open FROM hoods')
const byName = new Map(osm.map((h) => [norm(h.name), h]))
let ok = 0, open = 0
const missing = []
for (const m of municipalities) for (const h of m.hoods) { const f = byName.get(norm(h)); if (!f) missing.push(`${m.ar}: ${h}`); else if (f.open) open++; else ok++ }
console.log({ listed: municipalities.flatMap((m) => m.hoods).length, matchedClosed: ok, matchedOpen: open, missing })
const used = new Set(municipalities.flatMap((m) => m.hoods.map(norm)))
console.log('OSM names not in the paper:', osm.filter((h) => !used.has(norm(h.name))).map((h) => h.name).join('، '))
const PLACES = { 'ساحة التحرير': [33.3278, 44.4087], 'شارع المتنبي': [33.3404, 44.3882], 'ساحة الميدان': [33.3455, 44.3855], 'كهرمانة': [33.3114, 44.4241], 'ساحة الفردوس': [33.3145, 44.4195], 'الجادرية': [33.2766, 44.3785], 'الأعظمية': [33.3717, 44.359], 'الكاظمية': [33.3811, 44.3375], 'نصب الشهيد': [33.3429, 44.4474], 'المتحف العراقي': [33.3283, 44.3855], 'الزوراء': [33.3076, 44.3767], 'المنصور': [33.3195, 44.3521], 'مدينة الصدر': [33.386, 44.459], 'حي القاهرة': [33.3805, 44.3953] }
for (const [n, [lat, lon]] of Object.entries(PLACES)) console.log(n, '->', (await ask(`SELECT name FROM hoods WHERE NOT ST_IsEmpty(g) AND ST_Contains(g, ST_Point(${lon}, ${lat}))`)).map((r) => r.name).join('، ') || 'no closed outline')
