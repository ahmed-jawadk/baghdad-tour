import type { Database } from '../lib/db.ts'
import { quote } from '../lib/db.ts'
import { log } from '../lib/log.ts'
import { loadMunicipalities, municipalityOfMahalla, normaliseArabic } from '../lib/municipality.ts'
import { ARABIC_NAME, ENGLISH_NAME, STREET_CODE } from '../lib/names.ts'

/** Bismayah is a new city outside Amanat Baghdad. */
const OUTSIDE = new Set(['بسماية'])

/**
 * Set by hand, because the only shared border is the river.
 * The UN list of 89 neighbourhoods puts Bo'aitha west of the Tigris in Al-Rashid, the district that Al-Dora was split from.
 */
const BY_HAND = new Map([['البعيثة', 'dora']])

type Basis = 'name' | 'street codes' | 'hand' | 'neighbours'

/**
 * Gives every neighbourhood outline a municipality. Creates the tables hoods, municipalities and city.
 *  1. By the published neighbourhood list.
 *  2. Otherwise by the mahalla codes on its streets.
 *  3. Otherwise by the longest shared border. These are marked, because they are our estimate.
 */
export async function districts(db: Database): Promise<void> {
  await db.run(`CREATE OR REPLACE TEMP TABLE outlines AS
    SELECT m.id, any_value(${ARABIC_NAME}) AS ar, any_value(${ENGLISH_NAME}) AS en, ST_BuildArea(ST_Collect(list(w.g))) AS g
    FROM (SELECT DISTINCT id, tags, ref FROM members WHERE tags['boundary'] = 'administrative') m
    JOIN (SELECT id, g FROM ways) w ON w.id = m.ref GROUP BY m.id`)
  const outlines = await db.all<{ id: string; ar: string }>(
    'SELECT id::VARCHAR AS id, ar FROM outlines',
  )
  const codes = await db.all<{ id: string; mahalla: number; streets: number }>(`
    SELECT o.id::VARCHAR AS id, s.mahalla, count(*)::INT AS streets FROM outlines o JOIN (
      SELECT regexp_extract(tags['name'], ${STREET_CODE}, 1)::INT AS mahalla, ST_Centroid(g) AS p FROM ways
      WHERE tags['highway'] IS NOT NULL AND regexp_matches(tags['name'], ${STREET_CODE})) s ON ST_Contains(o.g, s.p) GROUP BY ALL`)
  const borders = await db.all<{ a: string; b: string; metres: number }>(`
    SELECT a.id::VARCHAR AS a, b.id::VARCHAR AS b, ST_Length(ST_Intersection(ST_Boundary(a.g), ST_Boundary(b.g))) AS metres
    FROM outlines a JOIN outlines b ON a.id <> b.id AND ST_Intersects(a.g, b.g)`)

  const municipalities = loadMunicipalities()
  const byName = new Map<string, string[]>()
  for (const m of municipalities) {
    for (const hood of Object.keys(m.hoods)) {
      const key = normaliseArabic(hood)
      byName.set(key, [...(byName.get(key) ?? []), m.id])
    }
  }
  const byCodes = new Map<string, Map<string, number>>()
  for (const { id, mahalla, streets } of codes) {
    const municipality = municipalityOfMahalla(mahalla, municipalities)
    if (!municipality) continue
    const votes = byCodes.get(id) ?? new Map<string, number>()
    votes.set(municipality, (votes.get(municipality) ?? 0) + streets)
    byCodes.set(id, votes)
  }

  const chosen = new Map<string, { municipality: string; basis: Basis }>()
  const conflicts: string[] = []
  for (const { id, ar } of outlines) {
    if (OUTSIDE.has(ar)) continue
    const named = byName.get(normaliseArabic(ar)) ?? []
    const votes = [...(byCodes.get(id) ?? [])].sort((a, b) => b[1] - a[1])
    const voted = votes[0]?.[0]
    const only = named.length === 1 ? named[0] : undefined
    if (only && voted && only !== voted)
      conflicts.push(`${ar}: list says ${only}, street codes say ${voted}`)
    const byHand = BY_HAND.get(ar)
    if (byHand) chosen.set(id, { municipality: byHand, basis: 'hand' })
    else if (only) chosen.set(id, { municipality: only, basis: 'name' })
    else if (voted) chosen.set(id, { municipality: voted, basis: 'street codes' })
  }
  // Repeat, because a neighbour may itself be waiting for a neighbour.
  for (let round = 0; round < 5; round++) {
    for (const { id, ar } of outlines) {
      if (chosen.has(id) || OUTSIDE.has(ar)) continue
      const best = borders
        .filter((b) => b.a === id && chosen.has(b.b))
        .sort((a, b) => b.metres - a.metres)[0]
      const municipality = best && chosen.get(best.b)?.municipality
      if (municipality) chosen.set(id, { municipality, basis: 'neighbours' })
    }
  }

  const values = [...chosen].map(
    ([id, c]) => `(${id}, ${quote(c.municipality)}, ${quote(c.basis)})`,
  )
  await db.run(`CREATE OR REPLACE TABLE hoods AS SELECT o.id, o.ar, o.en, v.municipality, v.basis, o.g
    FROM outlines o JOIN (VALUES ${values.join(',')}) v(id, municipality, basis) ON v.id = o.id`)
  const list = municipalities.map(
    (m) => `(${quote(m.id)}, ${quote(m.side)}, ${quote(m.ar)}, ${quote(m.en)})`,
  )
  await db.run(`CREATE OR REPLACE TABLE municipalities AS SELECT v.*, u.g FROM (VALUES ${list.join(',')}) v(id, side, ar, en)
    JOIN (SELECT municipality, ST_Union_Agg(g) AS g FROM hoods GROUP BY 1) u ON u.municipality = v.id`)
  // Close the river and other gaps between neighbourhoods, then fill holes.
  await db.run(`CREATE OR REPLACE TABLE city AS SELECT ST_Union_Agg(ST_MakePolygon(ST_ExteriorRing(p.geom))) AS g
    FROM (SELECT unnest(ST_Dump(ST_Buffer(ST_Buffer(ST_Union_Agg(g), 700), -600))) AS p FROM hoods)`)

  const count = (basis: Basis): number =>
    [...chosen.values()].filter((c) => c.basis === basis).length
  log(
    `neighbourhoods: ${count('name')} by list, ${count('street codes')} by street codes, ${count('neighbours')} by neighbours`,
  )
  conflicts.forEach((c) => log(`  check: ${c}`))
}
