import { readFileSync } from 'node:fs'
import { FILES } from '../config.ts'
import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'

/** Metres. Family tombs and the rooms of the guards have one floor. Our estimate, from photos from the air. */
export const TOMB_HOUSE = 3.1

/**
 * Creates the tables cemeteries, with their ground, and cemetery_buildings: everything in them that the plot maker or a
 * computer put there. Where our plots cover shapes that a computer found, those shapes come back in found_tombs.
 */
export async function readCemeteries(db: Database): Promise<void> {
  const { cemeteries } = JSON.parse(readFileSync(FILES.cemeteries, 'utf8')) as {
    cemeteries: readonly { readonly ar: string; readonly way: number }[]
  }
  const ids = cemeteries.map(({ way }) => way).join(', ')
  await db.run(`CREATE OR REPLACE TABLE cemeteries AS SELECT id, ST_MakePolygon(g) AS g FROM ways
    WHERE id IN (${ids}) AND ST_IsClosed(g)`)
  const [{ found } = { found: 0 }] = await db.all<{ found: number }>(
    'SELECT count(*)::INT AS found FROM cemeteries',
  )
  if (found !== cemeteries.length)
    throw new Error(`Only ${found} of ${cemeteries.length} cemeteries are on the map`)
  await db.run(`CREATE OR REPLACE TABLE cemetery_buildings AS SELECT b.id, b.source FROM buildings b
    JOIN cemeteries c ON ST_Contains(c.g, ST_Centroid(b.g)) WHERE b.source <> 'traced'`)
  await db.run(`CREATE OR REPLACE TABLE found_tombs AS SELECT 'tomb ' || d.id AS id, d.g, d.area FROM detected d
    JOIN cemeteries c ON ST_Contains(c.g, d.centre)
    WHERE EXISTS (SELECT 1 FROM cemetery_buildings p JOIN buildings b USING (id) WHERE p.source = 'plot' AND ST_Intersects(b.g, d.g))
      AND NOT EXISTS (SELECT 1 FROM buildings b WHERE b.source <> 'plot' AND ST_Intersects(b.g, d.g))`)
  const [tombs] = await db.all<{ plots: number; tombs: number }>(
    `SELECT (SELECT count(*) FROM cemetery_buildings WHERE source = 'plot')::INT AS plots, (SELECT count(*) FROM found_tombs)::INT AS tombs`,
  )
  log(
    `filled ${found} cemeteries: ${tombs?.tombs} real shapes stand there instead of ${tombs?.plots} plots`,
  )
}
