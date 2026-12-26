import { readFileSync } from 'node:fs'
import { FILES } from '../config.ts'
import { quote, type Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'
import { ARABIC_NAME, ENGLISH_NAME } from '../lib/names.ts'
import { chooseSpokenName, type SpokenNameList, type StreetNames } from '../lib/spoken-names.ts'

/** Full road width in metres when the map doesn't say. These are estimates. One-way roads carry half the lanes. */
const WIDTHS = `CASE kind WHEN 'motorway' THEN 11.5 WHEN 'trunk' THEN 11 WHEN 'primary' THEN 10.5 WHEN 'secondary' THEN 10
  WHEN 'tertiary' THEN 8.5 WHEN 'street' THEN 6 WHEN 'service' THEN 4 WHEN 'track' THEN 3.5 WHEN 'pedestrian' THEN 6 ELSE 2 END
  * CASE WHEN link THEN 0.6 WHEN NOT oneway AND kind IN ('motorway', 'trunk', 'primary', 'secondary') THEN 1.4 ELSE 1 END`

/** Shows the name that people use where the map knows one. */
async function useSpokenNames(db: Database): Promise<void> {
  const list = JSON.parse(readFileSync(FILES.spokenNames, 'utf8')) as SpokenNameList
  const rows = await db.all<StreetNames & { id: string }>(`SELECT r.id::VARCHAR AS id, r.ar,
      concat_ws(';', w.tags['loc_name'], w.tags['alt_name']) AS second, coalesce(w.tags['alt_name:en'], '') AS "secondEn"
    FROM roads r JOIN ways w USING (id) WHERE w.tags['loc_name'] IS NOT NULL OR w.tags['alt_name'] IS NOT NULL`)
  const changes = rows.flatMap((row) => {
    const spoken = chooseSpokenName(row, list)
    return spoken
      ? [`(${row.id}, ${quote(spoken.ar)}, ${spoken.en === null ? 'NULL' : quote(spoken.en)})`]
      : []
  })
  if (changes.length === 0) return
  await db.run(`UPDATE roads SET ar = s.ar, en = coalesce(s.en, roads.en)
    FROM (VALUES ${changes.join(', ')}) s(id, ar, en) WHERE s.id = roads.id`)
  log(`${changes.length} pieces of road show the name that people use`)
}

/** Creates the table roads. Pavements and crossings are left out: the game builds pavements from the road itself. */
export async function roads(db: Database): Promise<void> {
  await db.run(`CREATE OR REPLACE TEMP TABLE road_tags AS SELECT id, tags, refs, g,
      regexp_replace(tags['highway'], '_link$', '') AS class,
      ends_with(tags['highway'], '_link') AS link,
      coalesce(TRY_CAST(tags['layer'] AS INT), CASE WHEN tags['bridge'] IS NOT NULL AND tags['bridge'] <> 'no' THEN 1
        WHEN tags['tunnel'] IS NOT NULL AND tags['tunnel'] <> 'no' THEN -1 ELSE 0 END) AS level
    FROM ways WHERE tags['highway'] IS NOT NULL AND coalesce(tags['area'], 'no') <> 'yes'
      AND coalesce(tags['footway'], '') NOT IN ('sidewalk', 'crossing', 'traffic_island')`)
  await db.run(`CREATE OR REPLACE TEMP TABLE road_kinds AS SELECT id, tags, refs, g, link, level,
      CASE WHEN class IN ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'service', 'track', 'pedestrian') THEN class
        WHEN class IN ('residential', 'unclassified', 'living_street', 'road') THEN 'street'
        WHEN class IN ('footway', 'path', 'steps', 'cycleway', 'corridor') THEN 'path' END AS kind,
      tags['oneway'] IN ('yes', '1', 'true', '-1') OR coalesce(tags['junction'], '') IN ('roundabout', 'circular') OR class = 'motorway' AS oneway
    FROM road_tags`)
  await db.run(`CREATE OR REPLACE TABLE roads AS SELECT id, kind, coalesce(oneway, false) AS oneway, link,
      coalesce(tags['bridge'], 'no') <> 'no' AS bridge, coalesce(tags['tunnel'], 'no') <> 'no' AS tunnel,
      coalesce(tags['access'], 'yes') IN ('private', 'no') AS restricted, level,
      coalesce(TRY_CAST(tags['width'] AS DOUBLE), TRY_CAST(tags['lanes'] AS INT) * 3.4 + 1, ${WIDTHS}) AS width,
      ${ARABIC_NAME} AS ar, ${ENGLISH_NAME} AS en,
      CASE WHEN tags['oneway'] = '-1' THEN list_reverse(refs) ELSE refs END AS refs,
      CASE WHEN tags['oneway'] = '-1' THEN ST_Reverse(g) ELSE g END AS g
    FROM (SELECT * REPLACE (coalesce(oneway, false) AS oneway) FROM road_kinds) WHERE kind IS NOT NULL`)

  await useSpokenNames(db)
  const local = JSON.parse(readFileSync(FILES.localNames, 'utf8')) as {
    roads: { ids: number[]; ar: string; en: string }[]
  }
  for (const { ids, ar, en } of local.roads)
    await db.run(
      `UPDATE roads SET ar = ${quote(ar)}, en = ${quote(en)} WHERE id IN (${ids.join(', ')})`,
    )

  // Old alleys are narrower than our default. Where hand-drawn walls stand close, let them set the width.
  await db.run(`CREATE OR REPLACE TEMP TABLE clearance AS SELECT r.id, min(ST_Distance(r.g, w.g)) AS metres
    FROM (SELECT * FROM roads WHERE level = 0 AND kind IN ('street', 'service', 'pedestrian', 'path', 'tertiary')) r
    JOIN (SELECT g FROM ways WHERE tags['building'] IS NOT NULL) w ON ST_DWithin(r.g, w.g, 5) GROUP BY r.id`)
  await db.run(`UPDATE roads SET width = greatest(1.8, c.metres * 1.9) FROM clearance c
    WHERE c.id = roads.id AND c.metres > 0.3 AND c.metres * 2 < roads.width`)

  const [count] = await db.all<
    Record<string, number>
  >(`SELECT count(*)::INT AS n, count(*) FILTER (ar <> '' OR en <> '')::INT AS named,
    count(*) FILTER (tunnel)::INT AS tunnels, count(*) FILTER (bridge)::INT AS bridges FROM roads`)
  log(
    `roads: ${count?.n}, named ${count?.named}, bridges ${count?.bridges}, tunnels ${count?.tunnels}`,
  )
}
