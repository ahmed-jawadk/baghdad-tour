import { readFileSync } from 'node:fs'
import { lonLatToWorld } from '../../src/shared/geo.ts'
import type { BridgeDeck, LandmarkSite, RoundPart } from '../../src/shared/landmarks.ts'
import { FILES } from '../config.ts'
import { quote, type Database } from '../lib/db.ts'
import { outlineOfDeck } from '../lib/deck.ts'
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
  /** The same for shapes that a computer found in pictures from space, where nobody has drawn the building yet. */
  readonly found?: readonly (readonly [lon: number, lat: number])[]
  /** City walls that the map draws as a line. */
  readonly walls?: readonly number[]
  /** A piece of the wall around a walled site, where a photo shows an open fence. The model brings the fence. */
  readonly fence?: readonly (readonly [lon: number, lat: number])[]
  /** A line along a street where photos show a free view of the place: none of our trees stand there. */
  readonly free?: readonly (readonly [lon: number, lat: number])[]
  /** Outlines that we measured in photos, because nobody has drawn the building yet. The first one is the largest. */
  readonly measured?: readonly (readonly (readonly [lon: number, lat: number])[])[]
  /** Roads that the map draws and the model brings itself, such as a raised driveway. */
  readonly without?: readonly number[]
  readonly hangs?: HangingInput
  /** Metres around its middle without trees, where photos show an open square. */
  readonly open?: number
  /** Palms that photos show there and nobody has mapped. */
  readonly palms?: readonly (readonly [lon: number, lat: number])[]
  /** That square is paved. */
  readonly paved?: boolean
  /** Grass on the map that stays grass in a paved square. */
  readonly lawns?: readonly number[]
  /** The edge of all its land. Only buildings that somebody drew on the map stand there. */
  readonly grounds?: readonly (readonly [lon: number, lat: number])[]
  /** The edge of a courtyard between several buildings. The model paves it, so no trees of ours stand there. */
  readonly court?: readonly (readonly [lon: number, lat: number])[]
  /** The wall around its site on the map. We don't invent houses inside it. */
  readonly yard?: number
  /** See LandmarkSite. */
  readonly greet?: number
}

/** The part of a bridge that hangs on cables, in the middle of its river. The map only draws the road. */
interface HangingInput {
  readonly ways: readonly number[]
  readonly long: number
  readonly wide: number
}

/** Ground that belongs to a place without a building on the map. */
export interface Clearing {
  readonly ring: readonly number[]
  /** Nothing to draw there: the open square around a statue, or a bridge whose road is already on the map. */
  readonly flat: boolean
}

export interface Landmarks {
  readonly sites: LandmarkSite[]
  /** Lines where the wall of a walled site stays open. */
  readonly fences: number[][]
  readonly clearings: Clearing[]
}

/** Square metres. The Tigris, not a pond beside the road. */
const RIVER = 200_000

/** Metres beside the road of a bridge that belong to its model: footpaths and lamps. */
const BESIDE_ROAD = 3.5

/** Metres on both sides of a line with a free view. */
const BESIDE_VIEW = 4

/** Metres on both sides of the middle of a city wall where no tree of ours may stand. */
const BESIDE_WALL = 3

const CENTIMETRES = 100
const round = (metres: number): number => Math.round(metres * CENTIMETRES) / CENTIMETRES

const lineOnMap = (line: readonly (readonly [lon: number, lat: number])[]): number[] =>
  line.flatMap(([lon, lat]) => {
    const { x, y } = lonLatToWorld({ lon, lat })
    return [round(x), round(y)]
  })

const readInputs = (): readonly LandmarkInput[] =>
  (JSON.parse(readFileSync(FILES.landmarks, 'utf8')) as { landmarks: readonly LandmarkInput[] })
    .landmarks

/** The palms that belong to famous places, in world metres. */
export const readPalms = (): { x: number; y: number }[] =>
  readInputs()
    .flatMap(({ palms = [] }) => palms)
    .map(([lon, lat]) => lonLatToWorld({ lon, lat }))

/** Takes away the roads that are part of a model. Call it before anything else reads the roads. */
export async function leaveOutRoads(db: Database): Promise<void> {
  const ways = readInputs().flatMap(({ without = [] }) => without)
  if (ways.length > 0) await db.run(`DELETE FROM roads WHERE id IN (${ways.join(', ')})`)
}

/** Metres. A lawn and its square are never drawn on exactly the same line. Thinner pieces between them are left out. */
const SLIVER = 0.8

/** Metres from the edge of a square on the map to our kerb. Pavement and road lie on top, so more is no harm. */
const TO_KERB = 4

/** A paved square without its lawns. */
const withoutLawns = (square: string, ways: readonly number[]): string =>
  `ST_Buffer(ST_Buffer(ST_Difference(${square}, (SELECT ST_Union_Agg(ST_MakePolygon(g)) FROM ways WHERE id IN (${ways.join(', ')}))), -${SLIVER / 2}), ${SLIVER / 2})`

/** The map often draws a square as one paved shape, and its lawns on top. Our paving would hide them. */
export async function keepLawns(db: Database): Promise<void> {
  for (const { lawns } of readInputs())
    if (lawns)
      await db.run(
        `UPDATE areas SET g = ${withoutLawns('g', lawns)} WHERE kind = 'plaza'
          AND ST_Intersects(g, (SELECT ST_Union_Agg(ST_MakePolygon(g)) FROM ways WHERE id IN (${lawns.join(', ')})))`,
      )
}

/**
 * Finds the famous places that have their own model, and creates the table landmark_buildings: the buildings on the map
 * that these models replace. The table landmark_courts has what would stand in their courtyards, and landmark_squares
 * has the paved ones. Returns the outline and position of every one, for the file landmarks.json, and the ground that
 * has to stay free for those that the map doesn't show as a building.
 */
export async function readLandmarks(
  db: Database,
  raised: ReadonlyMap<string, RaisedLine>,
  bridges: ReadonlyMap<string, BridgeDeck>,
): Promise<Landmarks> {
  const landmarks = readInputs()
  /** The outlines of bridges that the map only draws as a road. */
  const spanning = new Map<string, number[]>()
  for (const { id, hangs } of landmarks)
    if (hangs) spanning.set(id, await hangingPart(db, id, hangs))
  for (const [id, { points, half }] of bridges)
    spanning.set(id, outlineOfDeck(points, half, BESIDE_ROAD).map(round))
  const measuredRings = (shapes: LandmarkInput['measured'] = []): number[][] =>
    shapes.map(lineOnMap)
  const shapes = landmarks.flatMap(
    ({ id, buildings = [], ways = [], points = [], at = [], found = [], measured }) => [
      ...measuredRings(measured).map((ring, order) => ({
        ...{ id, order, what: `outline ${order + 1} from photos` },
        from: `SELECT ST_GeomFromText('${polygonText(ring)}') AS g`,
      })),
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
      ...found.map(([lon, lat], order) => ({
        ...{ id, order: 200 + order, what: `the shape at ${lat}, ${lon}` },
        from: `SELECT g FROM buildings WHERE source = 'detected' AND ST_Contains(g, to_world(ST_Point(${lon}, ${lat}))) LIMIT 1`,
      })),
      ...points.map((point, order) => ({
        ...{ id, order, what: `node ${point}` },
        from: `SELECT g FROM points WHERE id = ${point}`,
      })),
      ...[spanning.get(id) ?? []]
        .filter(({ length }) => length > 0)
        .map((ring) => ({
          ...{ id, order: 0, what: 'the part above the river' },
          from: `SELECT ST_GeomFromText('${polygonText(ring)}') AS g`,
        })),
    ],
  )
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
  for (const { yard } of landmarks)
    if (yard)
      await db.run(`INSERT INTO landmark_courts SELECT id FROM buildings WHERE source = 'plot'
        AND ST_Intersects(g, (SELECT ST_MakePolygon(g) FROM ways WHERE id = ${yard}))`)
  const courts = new Map(
    landmarks.flatMap(({ id, court }) => (court ? [[id, lineOnMap(court)] as const] : [])),
  )
  for (const { grounds } of landmarks)
    if (grounds)
      await db.run(`INSERT INTO landmark_courts SELECT id FROM buildings WHERE source <> 'traced'
        AND ST_Contains(ST_GeomFromText('${polygonText(lineOnMap(grounds))}'), ST_Centroid(g))`)
  const paved = landmarks.filter((l) => l.pavedCourts).map((l) => quote(l.id))
  await db.run(`CREATE OR REPLACE TABLE landmark_squares AS
    SELECT ST_MakePolygon(ST_ExteriorRing(g)) AS g FROM landmark_shapes
    WHERE landmark IN (${paved.join(', ')}) AND ST_NumInteriorRings(g) > 0`)
  for (const { id, open, paved: isPaved, lawns } of landmarks)
    if (isPaved && lawns)
      await db.run(
        `INSERT INTO landmark_squares SELECT ${withoutLawns(`ST_Buffer(g, ${TO_KERB})`, lawns)} FROM landmark_shapes WHERE landmark = ${quote(id)} ORDER BY ST_Area(g) DESC LIMIT 1`,
      )
    else if (open && isPaved)
      await db.run(
        `INSERT INTO landmark_squares SELECT ST_Buffer(ST_Centroid(g), ${open}, 6) FROM landmark_shapes WHERE landmark = ${quote(id)} LIMIT 1`,
      )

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
  const walls = new Map<string, number[][]>()
  for (const { id, walls: ways } of landmarks) if (ways) walls.set(id, await linesOf(db, id, ways))
  const fences = new Map(
    landmarks.flatMap(({ id, fence }) => (fence ? [[id, lineOnMap(fence)] as const] : [])),
  )
  for (const [id, line] of fences) walls.set(id, [...(walls.get(id) ?? []), line])
  const decks = new Map<string, number>()
  for (const { id, onBridge } of landmarks)
    if (onBridge) decks.set(id, await deckBelow(db, raised, id))
  log(`found ${landmarks.length} landmarks`)
  const sites = landmarks.map(({ id, clear = 0, greet }): LandmarkSite => {
    const own = rows.filter((r) => r.landmark === id)
    const first = own[0]
    const deck = bridges.get(id)
    const lines = walls.get(id)
    const court = courts.get(id)
    return {
      id,
      x: round(first?.x ?? 0),
      y: round(first?.y ?? 0),
      up: round(decks.get(id) ?? 0),
      clear,
      ...(greet !== undefined && { greet }),
      ...(lines && { walls: lines }),
      ...(court && { court }),
      ...(deck && {
        deck: {
          ...deck,
          points: deck.points.map(round),
          heights: deck.heights.map(round),
          half: round(deck.half),
        },
      }),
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
  return {
    sites,
    fences: [...fences.values()],
    clearings: [
      ...sites.flatMap((s) =>
        s.clear > 0 ? [{ ring: circleAround(s, s.clear), flat: false }] : [],
      ),
      // A building is kept in the tile of its middle. Its other tiles would plant trees inside it.
      ...sites.flatMap(({ shapes }) =>
        shapes.flatMap((rings) => rings.slice(0, 1).map((ring) => ({ ring, flat: true }))),
      ),
      ...[...courts.values()].map((ring) => ({ ring, flat: true })),
      ...landmarks.flatMap(({ free }) =>
        free ? [{ ring: outlineOfDeck(lineOnMap(free), 0, BESIDE_VIEW), flat: true }] : [],
      ),
      // Not flat, so that the map from above shows them. Nobody else has drawn them there.
      ...landmarks.flatMap(({ measured }) =>
        measuredRings(measured).map((ring) => ({ ring, flat: false })),
      ),
      ...landmarks.flatMap(({ id, open }) => {
        const site = sites.find((s) => s.id === id)
        return site && open ? [{ ring: circleAround(site, open), flat: true }] : []
      }),
      ...[
        ...spanning.values(),
        ...[...walls.values()].flat().map((line) => outlineOfDeck(line, 0, BESIDE_WALL)),
      ].map((ring) => ({ ring, flat: true })),
    ],
  }
}

/** The points of ways that are lines, in world metres. */
async function linesOf(db: Database, id: string, ways: readonly number[]): Promise<number[][]> {
  const rows = await db.all<{ way: string; g: string }>(
    `SELECT id::VARCHAR AS way, ST_AsGeoJSON(g) AS g FROM ways WHERE id IN (${ways.join(', ')})`,
  )
  return ways.map((way) => {
    const row = rows.find((r) => r.way === String(way))
    if (!row) throw new Error(`Not on the map any more: ${id} (way ${way})`)
    return (JSON.parse(row.g) as { coordinates: number[][] }).coordinates.flatMap((p) =>
      p.map(round),
    )
  })
}

/** A statue or a platform is no building on the map. A round shape takes its place. */
function circleAround({ x, y }: LandmarkSite, radius: number): number[] {
  const sides = radius > 20 ? 40 : 12
  return Array.from({ length: sides }, (_, i) => {
    const angle = (i / sides) * Math.PI * 2
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]
  }).flat()
}

const polygonText = (ring: readonly number[]): string => {
  const corners = Array.from({ length: ring.length / 2 }, (_, i) =>
    ring.slice(i * 2, i * 2 + 2).join(' '),
  )
  return `POLYGON((${[...corners, corners[0]].join(', ')}))`
}

/** A rectangle along the bridge. Its middle is the middle of the river, measured on every carriageway. */
async function hangingPart(
  db: Database,
  id: string,
  { ways, long, wide }: HangingInput,
): Promise<number[]> {
  const crossings = await db.all<{ ax: number; ay: number; bx: number; by: number }>(
    `SELECT ST_X(ST_StartPoint(g)) AS ax, ST_Y(ST_StartPoint(g)) AS ay, ST_X(ST_EndPoint(g)) AS bx, ST_Y(ST_EndPoint(g)) AS by
     FROM (SELECT ST_Intersection(r.g, a.g) AS g FROM roads r JOIN areas a ON ST_Intersects(r.g, a.g)
       WHERE r.id IN (${ways.join(', ')}) AND a.kind = 'water' AND ST_Area(a.g) > ${RIVER})
     WHERE ST_GeometryType(g) = 'LINESTRING' ORDER BY ax`,
  )
  const [first] = crossings
  if (!first || crossings.length !== ways.length)
    throw new Error(`${id} crosses the river ${crossings.length} times, not ${ways.length}`)
  let [east, north] = [0, 0]
  for (const { ax, ay, bx, by } of crossings) {
    // The two carriageways run in opposite directions.
    const same = (bx - ax) * (first.bx - first.ax) + (by - ay) * (first.by - first.ay) > 0 ? 1 : -1
    east += (bx - ax) * same
    north += (by - ay) * same
  }
  const length = Math.hypot(east, north)
  const [ux, uy] = [east / length, north / length]
  const middle = (pick: (c: (typeof crossings)[number]) => number): number =>
    crossings.reduce((sum, c) => sum + pick(c), 0) / crossings.length / 2
  const [x, y] = [middle((c) => c.ax + c.bx), middle((c) => c.ay + c.by)]
  return (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const
  ).flatMap(([along, aside]) => [
    round(x + (ux * along * long - uy * aside * wide) / 2),
    round(y + (uy * along * long + ux * aside * wide) / 2),
  ])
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
