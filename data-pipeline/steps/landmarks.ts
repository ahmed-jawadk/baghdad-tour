import { readFileSync } from 'node:fs'
import type { LandmarkSite, RoundPart } from '../../src/shared/landmarks.ts'
import { FILES } from '../config.ts'
import { quote, type Database } from '../lib/db.ts'
import type { RaisedLine } from '../lib/elevation.ts'
import { log } from '../lib/log.ts'

interface LandmarkInput {
  readonly id: string
  readonly buildings?: readonly string[]
  readonly ways?: readonly number[]
  readonly points?: readonly number[]
  readonly clear?: number
  readonly onBridge?: boolean
  /** Its courtyards are paved squares, so none of our invented trees stand there. */
  readonly pavedCourts?: boolean
  readonly at?: readonly (readonly [lon: number, lat: number])[]
}

const CENTIMETRES = 100
const round = (metres: number): number => Math.round(metres * CENTIMETRES) / CENTIMETRES

/**
 * Finds the famous places that have their own model, and creates the table landmark_buildings: the buildings on the map
 * that these models replace. The table landmark_courts has what would stand in their courtyards, and landmark_squares
 * has the paved ones. Returns the outline and position of every one, for the file landmarks.json.
 */
export async function readLandmarks(
  db: Database,
  raised: ReadonlyMap<string, RaisedLine>,
): Promise<LandmarkSite[]> {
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

  // Shapes that a computer found in pictures from space. Inside a courtyard these are awnings, not houses.
  await db.run(`CREATE OR REPLACE TABLE landmark_courts AS SELECT DISTINCT b.id FROM buildings b
    JOIN landmark_shapes s ON ST_GeometryType(s.g) = 'POLYGON' AND ST_NumInteriorRings(s.g) > 0
      AND ST_Contains(ST_MakePolygon(ST_ExteriorRing(s.g)), ST_Centroid(b.g))
    WHERE b.source <> 'traced'`)
  const paved = landmarks.filter((l) => l.pavedCourts).map((l) => quote(l.id))
  await db.run(`CREATE OR REPLACE TABLE landmark_squares AS
    SELECT ST_MakePolygon(ST_ExteriorRing(g)) AS g FROM landmark_shapes
    WHERE landmark IN (${paved.join(', ')}) AND ST_NumInteriorRings(g) > 0`)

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
  const decks = new Map<string, number>()
  for (const { id, onBridge } of landmarks)
    if (onBridge) decks.set(id, await deckBelow(db, raised, id))
  log(`found ${landmarks.length} landmarks`)
  return landmarks.map(({ id, clear = 0 }) => {
    const own = rows.filter((r) => r.landmark === id)
    const first = own[0]
    return {
      id,
      x: round(first?.x ?? 0),
      y: round(first?.y ?? 0),
      up: round(decks.get(id) ?? 0),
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

/** Height of the bridge at a place that stands on it: the height of the closest point on its road. */
async function deckBelow(
  db: Database,
  raised: ReadonlyMap<string, RaisedLine>,
  id: string,
): Promise<number> {
  const [row] = await db.all<{ road: string; x: number; y: number }>(
    `SELECT r.id::VARCHAR AS road, ST_X(ST_Centroid(s.g)) AS x, ST_Y(ST_Centroid(s.g)) AS y
     FROM landmark_shapes s JOIN roads r ON r.bridge AND ST_Intersects(r.g, s.g)
     WHERE s.landmark = ${quote(id)} ORDER BY r.id LIMIT 1`,
  )
  const line = row && raised.get(row.road)
  if (!line) throw new Error(`${id} stands on no bridge`)
  let best = { away: Infinity, up: 0 }
  for (let i = 0; i + 1 < line.heights.length; i++) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = line.points.slice(i * 2, i * 2 + 4)
    const [dx, dy] = [bx - ax, by - ay]
    const along = ((row.x - ax) * dx + (row.y - ay) * dy) / (dx * dx + dy * dy || 1)
    const share = Math.min(1, Math.max(0, along))
    const away = Math.hypot(ax + dx * share - row.x, ay + dy * share - row.y)
    const [low = 0, high = 0] = line.heights.slice(i, i + 2)
    if (away < best.away) best = { away, up: low + (high - low) * share }
  }
  return best.up
}
