import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'
import { ARABIC_NAME, ENGLISH_NAME } from '../lib/names.ts'

const KIND = `CASE
  WHEN tags['natural'] = 'water' AND coalesce(tags['water'], '') NOT IN ('wastewater', 'reflecting_pool') THEN 'water'
  WHEN tags['landuse'] IN ('basin', 'reservoir') OR tags['waterway'] = 'riverbank' THEN 'water'
  WHEN tags['leisure'] IN ('pitch', 'stadium', 'track') THEN 'sport'
  WHEN tags['highway'] = 'pedestrian' AND tags['area'] = 'yes' OR tags['place'] = 'square' THEN 'plaza'
  WHEN tags['leisure'] IN ('park', 'garden') OR tags['landuse'] IN ('grass', 'flowerbed', 'greenery', 'recreation_ground', 'village_green') THEN 'park'
  WHEN tags['landuse'] IN ('orchard', 'forest') OR tags['natural'] = 'wood' THEN 'grove'
  WHEN tags['landuse'] IN ('farmland', 'meadow', 'farmyard', 'plant_nursery') THEN 'farmland' END`

/** Default width of a canal drawn as a single line, in metres. An estimate. */
const CANAL_WIDTH = 9

/** Creates the tables areas and military. */
export async function areas(db: Database): Promise<void> {
  await db.run(`CREATE OR REPLACE TEMP TABLE shapes AS
    SELECT tags, ST_MakeValid(ST_MakePolygon(g)) AS g FROM ways WHERE ST_IsClosed(g) AND ST_NPoints(g) > 3
      AND (tags['natural'] IS NOT NULL OR tags['landuse'] IS NOT NULL OR tags['leisure'] IS NOT NULL OR tags['highway'] = 'pedestrian'
        OR tags['place'] = 'square' OR tags['waterway'] IS NOT NULL OR tags['military'] IS NOT NULL)
    UNION ALL
    SELECT any_value(m.tags), ST_BuildArea(ST_Collect(list(w.g))) FROM (SELECT DISTINCT id, tags, ref FROM members WHERE tags['type'] = 'multipolygon' AND tags['building'] IS NULL) m
      JOIN ways w ON w.id = m.ref GROUP BY m.id`)
  await db.run(`CREATE OR REPLACE TABLE areas AS SELECT row_number() OVER () AS id, * FROM (
      SELECT kind, ar, en, unnest(ST_Dump(g)).geom AS g FROM (SELECT ${KIND} AS kind, ${ARABIC_NAME} AS ar, ${ENGLISH_NAME} AS en, g FROM shapes) WHERE kind IS NOT NULL
      UNION ALL
      SELECT 'water', ${ARABIC_NAME}, ${ENGLISH_NAME}, ST_Buffer(g, coalesce(TRY_CAST(tags['width'] AS DOUBLE), ${CANAL_WIDTH}) / 2, 2)
      FROM ways WHERE tags['waterway'] = 'canal' AND coalesce(tags['tunnel'], 'no') = 'no'
    ) WHERE ST_GeometryType(g) = 'POLYGON' AND ST_Area(g) > 12`)
  await db.run(
    `CREATE OR REPLACE TABLE military AS SELECT g FROM shapes WHERE tags['military'] IS NOT NULL OR tags['landuse'] = 'military'`,
  )
  const rows = await db.all<{ kind: string; n: number; km2: number }>(
    `SELECT a.kind, count(*)::INT AS n, round(sum(ST_Area(ST_Intersection(a.g, c.g))) / 1e6, 1) AS km2 FROM areas a JOIN city c ON ST_Intersects(a.g, c.g) GROUP BY 1 ORDER BY 3 DESC`,
  )
  log(`areas: ${rows.map((r) => `${r.kind} ${r.n} (${r.km2} km²)`).join(', ')}`)
}
