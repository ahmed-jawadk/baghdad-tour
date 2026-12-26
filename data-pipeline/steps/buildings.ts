import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'
import { ARABIC_NAME, ENGLISH_NAME } from '../lib/names.ts'
import { LARGE_DETECTED } from './blocks.ts'

const KIND = `CASE
  WHEN tags['amenity'] = 'place_of_worship' OR tags['building'] IN ('mosque', 'church', 'cathedral', 'chapel', 'shrine', 'synagogue', 'temple') THEN 'worship'
  WHEN tags['building'] IN ('school', 'college', 'university', 'kindergarten') OR tags['amenity'] IN ('school', 'college', 'university', 'kindergarten') THEN 'school'
  WHEN tags['building'] IN ('hospital', 'clinic') OR tags['amenity'] IN ('hospital', 'clinic') THEN 'health'
  WHEN tags['tourism'] = 'hotel' OR tags['building'] = 'hotel' THEN 'hotel'
  WHEN tags['historic'] IN ('monument', 'memorial', 'tomb', 'ruins', 'city_gate', 'citywalls', 'archaeological_site') OR tags['memorial'] IS NOT NULL OR tags['tourism'] = 'artwork' THEN 'monument'
  WHEN tags['building'] IN ('civic', 'public', 'train_station', 'museum', 'government', 'stadium') OR tags['tourism'] = 'museum' OR tags['historic'] IS NOT NULL OR tags['amenity'] IN ('library', 'theatre') THEN 'civic'
  WHEN tags['building'] IN ('industrial', 'warehouse', 'hangar', 'shed') THEN 'industrial'
  WHEN tags['shop'] IS NOT NULL OR tags['building'] IN ('retail', 'commercial', 'office', 'supermarket') OR tags['amenity'] IN ('cafe', 'restaurant', 'marketplace', 'bank') THEN 'shop'
  WHEN tags['building'] IN ('house', 'residential', 'apartments', 'terrace', 'semidetached_house', 'dormitory') THEN 'house'
  ELSE 'generic' END`

/** Creates the tables buildings and building_facts from three sources: drawn by people, detected by computer, and our plots. */
export async function buildings(db: Database): Promise<void> {
  // Detected shapes are used directly in open land, and everywhere when they are large.
  await db.run(`CREATE OR REPLACE TEMP TABLE open_detected AS 
    WITH placed AS (SELECT d.id, b.plan FROM detected d JOIN (SELECT g, plan FROM block_plan WHERE plan <> 'empty') b ON ST_Contains(b.g, d.centre))
    SELECT d.id, d.g FROM detected d ANTI JOIN placed USING (id)
    UNION ALL SELECT d.id, d.g FROM detected d JOIN placed p USING (id) WHERE p.plan = 'plots' AND d.area > ${LARGE_DETECTED}`)
  await db.run(`CREATE OR REPLACE TEMP TABLE clear_detected AS
    WITH cut AS (SELECT o.id, ST_Difference(any_value(o.g), ST_Union_Agg(b.g)) AS g FROM open_detected o
        JOIN (SELECT g FROM obstacles UNION ALL SELECT g FROM traced) b ON ST_Intersects(o.g, b.g) GROUP BY o.id),
      parts AS (SELECT unnest(ST_Dump(g)).geom AS g FROM cut)
    SELECT g FROM open_detected ANTI JOIN cut USING (id) UNION ALL SELECT g FROM parts WHERE ST_GeometryType(g) = 'POLYGON' AND ST_Area(g) > 20`)

  await db.run(
    `CREATE OR REPLACE TEMP TABLE main_roads AS SELECT g FROM roads WHERE level = 0 AND kind IN ('trunk', 'primary', 'secondary', 'tertiary')`,
  )
  await db.run(`CREATE OR REPLACE TABLE buildings AS
    WITH everything AS (
      SELECT 'traced' AS source, ${KIND} AS kind, ${ARABIC_NAME} AS ar, ${ENGLISH_NAME} AS en,
        coalesce(TRY_CAST(replace(tags['height'], ' m', '') AS DOUBLE), TRY_CAST(tags['building:levels'] AS DOUBLE) * 3.4 + 0.9) AS height, t.g
      FROM traced t JOIN city c ON ST_Intersects(c.g, t.g)
      UNION ALL SELECT 'plot', 'generic', '', '', NULL, g FROM built_plots
      UNION ALL SELECT 'detected', 'generic', '', '', NULL, g FROM clear_detected)
    SELECT row_number() OVER () AS id, * FROM everything`)
  await db.run(`CREATE OR REPLACE TABLE building_facts AS SELECT b.id, ST_Area(b.g) AS area, m.id IS NOT NULL AS main_road, z.id IS NOT NULL AS military, h.municipality
    FROM buildings b
    LEFT JOIN (SELECT DISTINCT b.id FROM buildings b JOIN main_roads r ON ST_DWithin(b.g, r.g, 13)) m USING (id)
    LEFT JOIN (SELECT DISTINCT b.id FROM buildings b JOIN military z ON ST_Intersects(b.g, z.g)) z USING (id)
    LEFT JOIN (SELECT b.id, any_value(h.municipality) AS municipality FROM buildings b JOIN hoods h ON ST_Contains(h.g, ST_Centroid(b.g)) GROUP BY b.id) h USING (id)`)
  const counts = await db.all<{ source: string; n: number }>(
    'SELECT source, count(*)::INT AS n FROM buildings GROUP BY 1 ORDER BY 2 DESC',
  )
  log(`buildings: ${counts.map((c) => `${c.source} ${c.n}`).join(', ')}`)
}
