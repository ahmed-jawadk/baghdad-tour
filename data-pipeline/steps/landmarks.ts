import { readFileSync } from 'node:fs'
import type { LandmarkSite, RoundPart } from '../../src/shared/landmarks.ts'
import { FILES } from '../config.ts'
import { quote, type Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'

interface LandmarkInput {
  readonly id: string
  readonly buildings?: readonly string[]
  readonly ways?: readonly number[]
  readonly points?: readonly number[]
  readonly clear?: number
  readonly at?: readonly (readonly [lon: number, lat: number])[]
}

const CENTIMETRES = 100
const round = (metres: number): number => Math.round(metres * CENTIMETRES) / CENTIMETRES

/**
 * Finds the famous places that have their own model, and creates the table landmark_buildings: the buildings on the map
 * that these models replace. Returns the outline and position of every one, for the file landmarks.json.
 */
export async function readLandmarks(db: Database): Promise<LandmarkSite[]> {
  const { landmarks } = JSON.parse(readFileSync(FILES.landmarks, 'utf8')) as {
    landmarks: readonly LandmarkInput[]
  }
  const shapes = landmarks.flatMap(({ id, buildings = [], ways = [], points = [], at = [] }) => [
    ...buildings.map((name, order) => ({
      ...{ id, order, what: name },
      from: `SELECT g FROM buildings WHERE source = 'traced' AND ar = ${quote(name)} ORDER BY ST_Area(g) DESC LIMIT 1`,
    })),
    ...ways.map((way, order) => ({
      ...{ id, order, what: `way ${way}` },
      from: `SELECT ST_MakePolygon(g) AS g FROM ways WHERE id = ${way}`,
    })),
    ...at.map(([lon, lat], order) => ({
      ...{ id, order: 100 + order, what: `the building at ${lat}, ${lon}` },
      from: `SELECT g FROM buildings WHERE source = 'traced' AND ST_Contains(g, to_world(ST_Point(${lon}, ${lat})))`,
    })),
    ...points.map((point, order) => ({
      ...{ id, order, what: `node ${point}` },
      from: `SELECT g FROM points WHERE id = ${point}`,
    })),
  ])
  await db.run(
    'CREATE OR REPLACE TEMP TABLE landmark_shapes (landmark VARCHAR, part INTEGER, what VARCHAR, g GEOMETRY)',
  )
  for (const { id, order, what, from } of shapes)
    await db.run(
      `INSERT INTO landmark_shapes SELECT ${quote(id)}, ${order}, ${quote(what)}, g FROM (${from})`,
    )
  // Some places are drawn once as a whole and again in small pieces, such as the gates of Khan Murjan.
  await db.run(`CREATE OR REPLACE TABLE landmark_buildings AS SELECT DISTINCT b.id FROM buildings b
    JOIN landmark_shapes s ON ST_Distance(ST_Centroid(b.g), ST_Centroid(s.g)) < 1
      OR (ST_Area(b.g) < ST_Area(s.g) / 2 AND ST_Contains(ST_Buffer(s.g, 2.5), ST_Centroid(b.g)))`)

  const rows = await db.all<{ landmark: string; what: string; x: number; y: number; g: string }>(
    `SELECT landmark, what, ST_X(ST_Centroid(g)) AS x, ST_Y(ST_Centroid(g)) AS y, ST_AsGeoJSON(g) AS g
     FROM landmark_shapes ORDER BY landmark, part`,
  )
  // Domes and minarets are drawn as circles. Some mappers drew one minaret as several rings above each other.
  const rounds = await db.all<RoundPart & { landmark: string }>(`SELECT s.landmark,
      ST_X(ST_Centroid(w.g)) AS x, ST_Y(ST_Centroid(w.g)) AS y, ST_Length(w.g) / (2 * pi()) AS radius,
      coalesce(w.tags['tower:type'] = 'minaret', false) AS tower
    FROM ways w JOIN (SELECT landmark, ST_Buffer(ST_Union_Agg(g), 2) AS g FROM landmark_shapes GROUP BY landmark) s
      ON ST_Contains(s.g, ST_Centroid(w.g))
    WHERE ST_IsClosed(w.g) AND (w.tags['tower:type'] = 'minaret' OR (w.tags['roof:shape'] = 'dome' AND w.tags['building:part'] IS NOT NULL))
    ORDER BY radius DESC, x, y`)
  const lost = shapes.filter((s) => !rows.some((r) => r.landmark === s.id && r.what === s.what))
  if (lost.length > 0)
    throw new Error(`Not on the map any more: ${lost.map((s) => `${s.id} (${s.what})`).join(', ')}`)
  log(`found ${landmarks.length} landmarks`)
  return landmarks.map(({ id, clear = 0 }) => {
    const own = rows.filter((r) => r.landmark === id)
    const first = own[0]
    return {
      id,
      x: round(first?.x ?? 0),
      y: round(first?.y ?? 0),
      clear,
      shapes: own.flatMap(({ g }) => {
        const { type, coordinates } = JSON.parse(g) as { type: string; coordinates: number[][][] }
        if (type !== 'Polygon') return []
        // GeoJSON repeats the first point at the end of a ring. We leave it out.
        return [coordinates.map((ring) => ring.slice(0, -1).flatMap((p) => p.map(round)))]
      }),
      rounds: rounds
        .filter((r) => r.landmark === id)
        .map(({ x, y, radius, tower }) => ({
          ...{ x: round(x), y: round(y), radius: round(radius), tower },
        })),
    }
  })
}
