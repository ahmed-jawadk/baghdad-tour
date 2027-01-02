import { readFileSync } from 'node:fs'
import { distanceToLine } from '../../src/engine/world/geometry.ts'
import { seededRandom, seedFromPosition } from '../../src/shared/random.ts'
import { tileIndex, tileKey, type Lamp } from '../../src/shared/tile.ts'
import { FILES } from '../config.ts'
import type { Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'

/** Metres between two trees of a row. The map only draws the row as a line. */
const ROW_SPACING = 8
/** Share of rows without a kind that are palms. Our estimate: most green strips in Baghdad have them. */
const PALM_ROWS = 0.6
/** The same for single trees. */
const PALM_TREES = 0.45
/** Metres that stay free between the asphalt and a trunk or a post, and how far either may move to get there. */
const ASIDE = { free: 0.55, most: 2.6 } as const
/** Metres around a lamp where it looks for its street. */
const LAMP_REACH = 16
/** Metres from the ground to the light: on a main street, on a smaller one and beside a path. */
const LAMP_HEIGHT = { main: 9, street: 6.5, path: 3.6 } as const

interface Point {
  readonly x: number
  readonly y: number
}

interface NearRoad {
  readonly rank: 'main' | 'street' | 'path'
  readonly width: number
  readonly points: readonly number[]
}

export interface MappedThings {
  readonly palms: number[]
  readonly leafy: number[]
  readonly lamps: Lamp[]
}

/**
 * All things of a table that stand free, each with the streets around it. Every join has only one condition, because
 * only then the database finds the pairs with its map index instead of comparing everything.
 */
async function withRoads(db: Database, things: string): Promise<ThingRow[]> {
  await db.run(`CREATE OR REPLACE TEMP TABLE free_things AS SELECT t.id, t.g FROM ${things} t
    SEMI JOIN (SELECT t.id FROM ${things} t JOIN city c ON ST_Intersects(c.g, t.g)) inside USING (id)
    ANTI JOIN (SELECT t.id FROM ${things} t JOIN standing s ON ST_Intersects(s.g, t.g)) blocked USING (id)`)
  return db.all<ThingRow>(`WITH near AS (SELECT t.id, r.kind, r.width, r.g, t.g AS place
      FROM free_things t JOIN flat_roads r ON ST_DWithin(t.g, r.g, ${LAMP_REACH + 8})),
    lists AS (SELECT id, list({
        'rank': CASE WHEN kind IN ('motorway', 'trunk', 'primary', 'secondary', 'tertiary') THEN 'main' WHEN kind IN ('path', 'pedestrian') THEN 'path' ELSE 'street' END,
        'width': width, 'line': ST_AsGeoJSON(ST_Intersection(g, ST_Buffer(place, 40))) }) AS roads FROM near GROUP BY id)
    SELECT t.id::VARCHAR AS id, ST_X(t.g) AS x, ST_Y(t.g) AS y, l.roads FROM free_things t LEFT JOIN lists l USING (id) ORDER BY t.id`)
}

interface ThingRow extends Point {
  readonly id: string
  readonly roads: readonly { rank: NearRoad['rank']; width: number; line: string }[] | null
}

/** A road that leaves the circle around a thing and comes back is cut into several lines. */
const roadsOf = ({ roads }: ThingRow): NearRoad[] =>
  (roads ?? []).flatMap((road) => {
    const { type, coordinates } = JSON.parse(road.line) as { type: string; coordinates: unknown }
    const lines =
      type === 'LineString'
        ? [coordinates as number[][]]
        : type === 'MultiLineString'
          ? (coordinates as number[][][])
          : []
    return lines.map((line) => ({ rank: road.rank, width: road.width, points: line.flat() }))
  })

/** The closest point on a line. */
function closestOn({ x, y }: Point, points: readonly number[]): Point {
  let best = { x, y, away: Infinity }
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i, i + 4)
    const [dx, dy] = [bx - ax, by - ay]
    const along = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)
    const share = Math.max(0, Math.min(1, along))
    const [px, py] = [ax + dx * share, ay + dy * share]
    const away = Math.hypot(px - x, py - y)
    if (away < best.away) best = { x: px, y: py, away }
  }
  return best
}

const inRoad = (place: Point, roads: readonly NearRoad[]): NearRoad | undefined =>
  roads.find(
    ({ rank, width, points }) =>
      rank !== 'path' && distanceToLine(place.x, place.y, points) < width / 2 + ASIDE.free - 0.01,
  )

/**
 * Our streets have a typical width, because the map rarely knows the real one. So a tree or a lamp can end up on the
 * asphalt. It moves to the edge, or is left out when there is no room.
 */
export function besideRoads(place: Point, roads: readonly NearRoad[]): Point | null {
  const blocked = inRoad(place, roads)
  if (!blocked) return place
  const middle = closestOn(place, blocked.points)
  const away = Math.hypot(place.x - middle.x, place.y - middle.y)
  const needed = blocked.width / 2 + ASIDE.free
  if (away < 0.05 || needed - away > ASIDE.most) return null
  const moved = {
    x: middle.x + ((place.x - middle.x) / away) * needed,
    y: middle.y + ((place.y - middle.y) / away) * needed,
  }
  return inRoad(moved, roads) ? null : moved
}

/** An arm points to the street. With a street on both sides, there are two arms. */
export function lampAt(place: Point, roads: readonly NearRoad[]): Lamp {
  const sides = roads
    .map((road) => {
      const { x, y } = closestOn(place, road.points)
      const gap = Math.hypot(x - place.x, y - place.y) - road.width / 2
      return { gap, rank: road.rank, turn: Math.atan2(y - place.y, x - place.x) }
    })
    .filter(({ gap }) => gap < LAMP_REACH)
    .sort((a, b) => a.gap - b.gap)
  const driven = sides.filter(({ rank }) => rank !== 'path')
  const [first] = driven.length > 0 && (driven[0]?.gap ?? 0) < 6 ? driven : sides
  if (!first) return { ...place, height: LAMP_HEIGHT.path, turn: 0, double: false }
  const double =
    first.rank === 'main' &&
    driven.some(({ gap, turn }) => gap < first.gap + 4 && Math.cos(turn - first.turn) < -0.8)
  return { ...place, height: LAMP_HEIGHT[first.rank], turn: first.turn, double }
}

/** Trees and lamps that people put on the map, sorted by tile. Those that stand inside a building are left out. */
export async function readStreetThings(db: Database): Promise<Map<string, MappedThings>> {
  const { palms } = JSON.parse(readFileSync(FILES.trees, 'utf8')) as {
    palms: readonly { ways?: readonly number[]; points?: readonly number[] }[]
  }
  const knownPalms = new Set(
    palms.flatMap(({ ways = [], points = [] }) => [...ways, ...points].map(String)),
  )
  await db.run('CREATE OR REPLACE TEMP TABLE flat_roads AS SELECT * FROM roads WHERE level = 0')
  await db.run(`CREATE OR REPLACE TEMP TABLE known_things AS SELECT g FROM points WHERE tags['natural'] = 'tree' OR tags['highway'] = 'street_lamp'
    UNION ALL SELECT g FROM ways WHERE tags['natural'] = 'tree_row'`)
  await db.run(`CREATE OR REPLACE TEMP TABLE standing AS SELECT g FROM buildings
    WHERE id IN (SELECT b.id FROM buildings b JOIN known_things t ON ST_Intersects(b.g, t.g))
      AND id NOT IN (SELECT id FROM landmark_courts) AND height IS DISTINCT FROM 0`)
  // A tree that grows below a bridge would stick out of its deck.
  await db.run(
    'INSERT INTO standing SELECT ST_Buffer(g, width / 2 + 2, 2) FROM roads WHERE level > 0',
  )
  const things = new Map<string, MappedThings>()
  const tileOf = ({ x, y }: Point): MappedThings => {
    const key = tileKey(tileIndex(x), tileIndex(y))
    const found = things.get(key) ?? { palms: [], leafy: [], lamps: [] }
    things.set(key, found)
    return found
  }
  let lost = 0
  const plant = (row: ThingRow, palm: boolean): void => {
    const place = besideRoads(row, roadsOf(row))
    if (!place) lost++
    else tileOf(place)[palm ? 'palms' : 'leafy'].push(place.x, place.y)
  }
  const chanceAt = ({ x, y }: Point): number => seededRandom(seedFromPosition(x, y))()

  await db.run(`CREATE OR REPLACE TEMP TABLE single_trees AS SELECT id, g, tags['leaf_type'] AS leaf FROM points
    WHERE tags['natural'] = 'tree'`)
  const kinds = new Map(
    (
      await db.all<{ id: string; leaf: string | null }>(
        'SELECT id::VARCHAR AS id, leaf FROM single_trees',
      )
    ).map(({ id, leaf }) => [id, leaf]),
  )
  const single = await withRoads(db, 'single_trees')
  for (const row of single) {
    const leaf = kinds.get(row.id)
    const palm = leaf ? leaf === 'palm' : chanceAt(row) < PALM_TREES
    plant(row, knownPalms.has(row.id) || palm)
  }

  // The number of each tree in its row is added to the id of the row.
  await db.run(`CREATE OR REPLACE TEMP TABLE row_trees AS
    WITH lines AS (SELECT id, g, greatest(1, round(ST_Length(g) / ${ROW_SPACING}))::INT AS n FROM ways WHERE tags['natural'] = 'tree_row')
    SELECT id::VARCHAR || '-' || i AS id, ST_LineInterpolatePoint(g, i / n::DOUBLE) AS g FROM lines, unnest(range(0, n + 1)) AS u(i)`)
  const rowKinds = new Map(
    (
      await db.all<{ id: string; leaf: string | null; x: number; y: number }>(
        `SELECT id::VARCHAR AS id, tags['leaf_type'] AS leaf, ST_X(ST_StartPoint(g)) AS x, ST_Y(ST_StartPoint(g)) AS y FROM ways WHERE tags['natural'] = 'tree_row'`,
      )
    ).map((row) => [
      row.id,
      knownPalms.has(row.id) || (row.leaf ? row.leaf === 'palm' : chanceAt(row) < PALM_ROWS),
    ]),
  )
  const inRows = await withRoads(db, 'row_trees')
  for (const row of inRows) plant(row, rowKinds.get(row.id.split('-')[0] ?? '') ?? false)
  const planted = [...things.values()].reduce(
    (n, t) => n + (t.palms.length + t.leafy.length) / 2,
    0,
  )
  log(
    `planted ${planted} trees from the map: ${single.length} single ones and ${inRows.length} in rows stand free, ${lost} found no room beside a street`,
  )

  await db.run(`CREATE OR REPLACE TEMP TABLE lamp_points AS SELECT id, g FROM points
    WHERE tags['highway'] = 'street_lamp' AND tags['lamp_mount'] IS DISTINCT FROM 'suspended'`)
  let lamps = 0
  for (const row of await withRoads(db, 'lamp_points')) {
    const roads = roadsOf(row)
    const place = besideRoads(row, roads)
    if (!place) continue
    tileOf(place).lamps.push(lampAt({ x: place.x, y: place.y }, roads))
    lamps++
  }
  log(`placed ${lamps} street lamps from the map`)
  return things
}
