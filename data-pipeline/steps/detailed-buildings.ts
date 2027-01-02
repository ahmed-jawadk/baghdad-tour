import { readFileSync } from 'node:fs'
import type { BuildingPart } from '../../src/shared/tile.ts'
import { FILES } from '../config.ts'
import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'

/** See data/reference/building-heights.json. */
interface Correction {
  readonly name: string
  readonly way?: number
  /** World metres of its middle, where the map has no outline of its own. */
  readonly at?: readonly [x: number, y: number]
}
interface KnownHeight extends Correction {
  readonly height: number
}
interface InParts extends Correction {
  readonly top?: number
}

/** Outlines on the map where no building stands. */
interface Gone {
  readonly name: string
  readonly ways: readonly number[]
}

export interface Corrections {
  readonly heights: ReadonlyMap<string, number>
  readonly parts: ReadonlyMap<string, readonly BuildingPart[]>
}

/** Square metres and metres. Smaller pieces are ornaments that nobody sees from the street. */
const SMALLEST_PART = { area: 1.2, height: 0.2 } as const

const middleOf = ({ way, at, name }: Correction): string => {
  if (at) return `ST_Point(${at[0]}, ${at[1]})`
  if (way) return `(SELECT ST_Centroid(ST_MakePolygon(g)) FROM ways WHERE id = ${way})`
  throw new Error(`${name} has no place`)
}

/** Takes away buildings that don't exist. Call it before anything else reads them, so that the street closes the gap. */
export async function leaveOutBuildings(db: Database): Promise<void> {
  const { gone } = JSON.parse(readFileSync(FILES.buildingHeights, 'utf8')) as {
    readonly gone: readonly Gone[]
  }
  for (const { name, ways } of gone) {
    const outlines = `SELECT ST_Centroid(ST_MakePolygon(g)) AS middle FROM ways WHERE id IN (${ways.join(', ')})`
    const found = await db.all(outlines)
    if (found.length !== ways.length) throw new Error(`Not on the map any more: ${name}`)
    await db.run(`DELETE FROM buildings WHERE source = 'traced' AND id IN (
      SELECT b.id FROM buildings b JOIN (${outlines}) w ON ST_DWithin(ST_Centroid(b.g), w.middle, 1))`)
  }
}

/**
 * Buildings whose height we know better than the map, and buildings that the map draws in detail. There, the outline
 * often has a height of 0 or only the height of its lowest floors, and the real shape is in smaller pieces inside it.
 */
export async function readCorrections(db: Database): Promise<Corrections> {
  const file = JSON.parse(readFileSync(FILES.buildingHeights, 'utf8')) as {
    readonly heights: readonly KnownHeight[]
    readonly parts: readonly InParts[]
  }
  const idOf = async (correction: Correction): Promise<string> => {
    const [row] = await db.all<{ id: string }>(`SELECT id::VARCHAR AS id FROM buildings
      WHERE source = 'traced' AND ST_DWithin(ST_Centroid(g), ${middleOf(correction)}, 1.5) ORDER BY ST_Area(g) DESC LIMIT 1`)
    if (!row) throw new Error(`Not on the map any more: ${correction.name}`)
    return row.id
  }
  const heights = new Map<string, number>()
  for (const known of file.heights) heights.set(await idOf(known), known.height)
  const parts = new Map<string, BuildingPart[]>()
  for (const detailed of file.parts) {
    const id = await idOf(detailed)
    const rows = await db.all<{ foot: number; top: number; shape: string }>(`WITH pieces AS (
        SELECT id, ST_MakePolygon(g) AS g, TRY_CAST(replace(tags['height'], ' m', '') AS DOUBLE) AS top,
          coalesce(TRY_CAST(replace(tags['min_height'], ' m', '') AS DOUBLE), 0) AS foot
        FROM ways WHERE tags['building:part'] IS NOT NULL AND ST_IsClosed(g) AND ST_NPoints(g) > 3)
      SELECT p.foot, p.top, ST_AsGeoJSON(p.g) AS shape FROM pieces p
      JOIN buildings b ON b.id = ${id} AND ST_Contains(ST_Buffer(b.g, 0.5), ST_Centroid(p.g))
      WHERE p.top - p.foot > ${SMALLEST_PART.height} AND ST_Area(p.g) > ${SMALLEST_PART.area} ORDER BY p.id`)
    if (rows.length === 0) throw new Error(`The map has no parts any more: ${detailed.name}`)
    const highest = Math.max(...rows.map((row) => row.top))
    parts.set(
      id,
      rows.map(({ foot, top, shape }) => ({
        foot,
        top: top === highest ? (detailed.top ?? top) : top,
        rings: (JSON.parse(shape) as { coordinates: number[][][] }).coordinates.map((ring) =>
          ring.slice(0, -1).flat(),
        ),
      })),
    )
  }
  log(`corrected ${heights.size} heights, and ${parts.size} buildings are built from their parts`)
  return { heights, parts }
}
