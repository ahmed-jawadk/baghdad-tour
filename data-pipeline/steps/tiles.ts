import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import {
  encodeTile,
  NOTHING_PLANTED,
  TILE_FORMAT_VERSION,
  TILE_SIZE,
  tileIndex,
  tileKey,
  type AreaKind,
  type AreaPiece,
  type Building,
  type BuildingKind,
  type BuildingPart,
  type BuildingSource,
  type BuildingStyle,
  type PlaceName,
  type RoadFinish,
  type RoadKind,
  type RoadPiece,
  type ShopStreet,
  type Tile,
} from '../../src/shared/tile.ts'
import { blocksOf } from '../../src/shared/blocks.ts'
import { buildingLook } from '../../src/shared/building-look.ts'
import {
  boxAround,
  chunkIndex,
  encodeFar,
  tileInChunk,
  TILES_PER_CHUNK,
  type FarBox,
} from '../../src/shared/far.ts'
import { inset, orient } from '../../src/shared/outline.ts'
import type { Manifest } from '../../src/shared/world.ts'
import { FILES } from '../config.ts'
import { clipLineToTiles, type LinePiece } from '../lib/clip.ts'
import type { Database } from '../lib/db.ts'
import { FabricGrid } from '../lib/fabric.ts'
import type { RaisedLine } from '../lib/elevation.ts'
import { estimateHeight } from '../lib/heights.ts'
import { log } from '../lib/log.ts'
import { openAlong, openForPassages, type Corridor } from '../lib/passages.ts'
import { seededRandom, seedFromPosition } from '../../src/shared/random.ts'
import { readRaisedRoads } from './elevation.ts'
import { fitBridges, shapeBridgeRoads } from './bridges.ts'
import { readCemeteries, TOMB_HOUSE } from './cemeteries.ts'
import { keepLawns, leaveOutRoads, readLandmarks, readPalms, type Clearing } from './landmarks.ts'
import { readCorridors } from './passages.ts'
import { readParkFences } from './park-fences.ts'
import { readPavements } from './pavements.ts'
import { readDistricts, readStartingPlaces } from './places.ts'
import { leaveOutBuildings, readCorrections } from './detailed-buildings.ts'
import { readRoadFinishes } from './road-finishes.ts'
import { readSignals } from './signals.ts'
import { readStreetThings } from './street-things.ts'

interface RoadRow {
  readonly id: string
  readonly kind: RoadKind
  readonly oneway: boolean
  readonly bridge: boolean
  readonly tunnel: boolean
  readonly link: boolean
  readonly restricted: boolean
  readonly level: number
  readonly width: number
  readonly shops: ShopStreet
  readonly ar: string
  readonly en: string
  readonly line: string
}

interface AreaRow {
  readonly tx: number
  readonly ty: number
  readonly kind: AreaKind
  readonly ar: string
  readonly en: string
  readonly shape: string
}

interface BuildingRow {
  readonly id: string
  readonly tx: number
  readonly ty: number
  readonly source: BuildingSource
  readonly kind: BuildingKind
  readonly style: BuildingStyle
  readonly ar: string
  readonly en: string
  readonly height: number | null
  readonly area: number
  readonly main_road: boolean
  readonly military: boolean
  readonly municipality: string | null
  /** The outline of a whole walled site, drawn as if it were one building. */
  readonly compound: boolean
  readonly landmark: boolean
  /** A small house over the graves of a family, not a home. */
  readonly tomb: boolean
  readonly shape: string
}

/** Only public places keep their name on the map. */
const NAMED_KINDS: readonly BuildingKind[] = [
  'worship',
  'school',
  'health',
  'hotel',
  'civic',
  'monument',
]
const COLUMNS_AT_ONCE = 12
/** Square metres. Smaller sheds can't be seen in the far city. */
const SMALLEST_FAR = 25
const SITE_WALL = { height: 3, thickness: 0.4 } as const
/** Kerbs and plinths are sometimes mapped as very low buildings. */
const LOWEST = 0.5

const nameOf = (row: { ar: string; en: string }): PlaceName | null =>
  row.ar || row.en ? { ar: row.ar, en: row.en } : null
/** GeoJSON repeats the first point at the end of a ring. We leave it out. */
const ringsOf = (shape: string): number[][] =>
  (JSON.parse(shape) as { coordinates: number[][][] }).coordinates.map((ring) =>
    ring.slice(0, -1).flat(),
  )

const pointsOf = (line: string): number[] =>
  (JSON.parse(line) as { coordinates: number[][] }).coordinates.flat()

function toRoad(
  row: RoadRow,
  { points, heights }: LinePiece | RaisedLine,
  finish?: RoadFinish,
): RoadPiece {
  const { kind, oneway, bridge, tunnel, link, restricted, level, width, shops } = row
  const flat = !heights?.some((h) => Math.abs(h) >= 0.05)
  return {
    ...{ kind, oneway, bridge, tunnel, link, restricted, level, width, shops },
    ...(finish && { finish }),
    name: nameOf(row),
    points,
    heights: flat ? null : heights,
  }
}

/** Only the wall around a site. What stands inside is not on the map, so we don't invent it. */
function toOuterWall(row: BuildingRow, fences: readonly (readonly number[])[]): Building {
  const [outline = []] = orient(ringsOf(row.shape))
  const rings = [outline, inset(outline, SITE_WALL.thickness)]
  const { height, thickness } = SITE_WALL
  // One open fence for each walled site is all that we need so far.
  const [parts] = fences.flatMap((line) => {
    const open = openAlong(rings, height, line, thickness * 2)
    return open ? [open] : []
  })
  return {
    kind: 'restricted',
    source: row.source,
    style: 'modern',
    height: SITE_WALL.height,
    heightEstimated: true,
    landmark: false,
    name: null,
    rings,
    ...(parts && { parts }),
  }
}

/** One floor and plain walls, without the windows and balconies of a home. */
const toTombHouse = ({ source, shape }: BuildingRow): Building => ({
  ...{ kind: 'monument', source, style: 'modern', landmark: false, name: null },
  ...{ height: TOMB_HOUSE, heightEstimated: true, rings: ringsOf(shape) },
})

function toBuilding(row: BuildingRow): Building {
  if (row.tomb && !row.landmark) return toTombHouse(row)
  const rings = ringsOf(row.shape)
  let kind = row.kind
  if (row.military) kind = 'restricted'
  else if (row.source !== 'traced' && row.area <= 550) kind = row.main_road ? 'shop' : 'house'
  const chance = seededRandom(seedFromPosition(rings[0]?.[0] ?? 0, rings[0]?.[1] ?? 0))()
  const known = row.height !== null && row.height > 0 && row.height < 260
  return {
    kind,
    source: row.source,
    style: row.style,
    heightEstimated: !known,
    landmark: row.landmark,
    rings,
    height: known
      ? Math.max(LOWEST, row.height as number)
      : estimateHeight({
          kind,
          style: row.style,
          area: row.area,
          mainRoad: row.main_road,
          municipality: row.municipality,
          chance,
        }),
    name: row.landmark || NAMED_KINDS.includes(kind) ? nameOf(row) : null,
  }
}

/** Where a road runs through a building, the way is open. Walled sites and famous places have their own shapes. */
function withPassages(row: BuildingRow, corridors: readonly Corridor[] | undefined): Building {
  const building = toBuilding(row)
  if (!corridors || row.landmark) return building
  const parts = openForPassages(building.rings, building.height, corridors)
  return parts ? { ...building, parts } : building
}

/** A building that the map draws in detail, with its floors stepping back and its tower on top. */
function inParts(row: BuildingRow, parts: readonly BuildingPart[]): Building {
  const height = Math.max(...parts.map(({ top }) => top))
  return { ...toBuilding({ ...row, height }), parts }
}

/** Stands where a famous place has no building on the map, so that no tree grows there. See Building for a height of 0. */
const standIn = ({ ring, flat }: Clearing): Building => ({
  ...{ kind: 'monument', source: 'traced', style: 'modern', height: flat ? 0 : LOWEST },
  ...{ heightEstimated: false, landmark: true, name: null, rings: [ring] },
})

const reachesTile = (
  { ring }: Clearing,
  { tx, ty }: { readonly tx: number; readonly ty: number },
): boolean =>
  [tx, ty].every((tile, axis) => {
    const side = ring.filter((_, i) => i % 2 === axis)
    return Math.max(...side) > tile * TILE_SIZE && Math.min(...side) < (tile + 1) * TILE_SIZE
  })

const NEIGHBOURS = [-1, 0, 1].flatMap((dx) =>
  [-1, 0, 1].flatMap((dy) => (dx || dy ? [[dx, dy] as const] : [])),
)
/** Metres. Wider than half of the widest road. */
const CLOSE = 14
/** Both directions of a flyover share one deck, and each has to see the other one. */
const CLOSE_TWIN = 24

/** The parts of a road that come close to a tile without lying in it. They need no name. */
function nearTile(road: RoadPiece, tx: number, ty: number): RoadPiece[] {
  const { points, heights } = road
  const close = road.finish && road.bridge ? CLOSE_TWIN : CLOSE
  const parts: RoadPiece[] = []
  let [from, to] = [0, 0]
  const finish = (): void => {
    if (to > from)
      parts.push({
        ...road,
        name: null,
        points: points.slice(from * 2, (to + 1) * 2),
        heights: heights?.slice(from, to + 1) ?? null,
      })
  }
  const reaches = (a: number, b: number, low: number): boolean =>
    Math.max(a, b) > low - close && Math.min(a, b) < low + TILE_SIZE + close
  for (let i = 0; (i + 1) * 2 < points.length; i++) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i * 2, i * 2 + 4)
    if (reaches(ax, bx, tx * TILE_SIZE) && reaches(ay, by, ty * TILE_SIZE)) to = i + 1
    else {
      finish()
      from = to = i + 1
    }
  }
  finish()
  return parts
}

const ROAD_COLUMNS =
  "r.id::VARCHAR AS id, r.kind, r.oneway, r.bridge, r.tunnel, r.link, r.restricted, r.level, r.width, r.ar, r.en, coalesce(s.shops, 'none') AS shops"
const WITH_SHOPS = 'LEFT JOIN shop_streets s USING (id)'

/** Writes the finished city into public/world. */
export async function tiles(db: Database): Promise<void> {
  await db.run(`CREATE OR REPLACE TABLE grid AS SELECT tx, ty, ST_MakeEnvelope(tx * ${TILE_SIZE}, ty * ${TILE_SIZE}, (tx + 1) * ${TILE_SIZE}, (ty + 1) * ${TILE_SIZE}) AS g
    FROM (SELECT unnest(range(-90, 60)) AS tx), (SELECT unnest(range(-70, 60)) AS ty)`)
  await db.run(
    'DELETE FROM grid WHERE NOT EXISTS (SELECT 1 FROM city c WHERE ST_Intersects(c.g, grid.g))',
  )
  const grid = await db.all<{ tx: number; ty: number }>(
    'SELECT tx::INT AS tx, ty::INT AS ty FROM grid ORDER BY ty, tx',
  )
  await shapeBridgeRoads(db)
  await leaveOutRoads(db)
  await keepLawns(db)
  await leaveOutBuildings(db)
  await readCemeteries(db)
  const raised = await readRaisedRoads(db)
  const bridges = await fitBridges(db, raised)
  const { sites: landmarks, clearings, fences } = await readLandmarks(db, raised, bridges)
  const { pavements, medians } = await readPavements(db, raised, clearings)
  log(`cut pavements for ${pavements.size} tiles`)
  const things = await readStreetThings(db)
  const corrections = await readCorrections(db)
  const city = new Map(
    grid.map(({ tx, ty }) => {
      const key = tileKey(tx, ty)
      const [roads, areas, buildings]: [RoadPiece[], AreaPiece[], Building[]] = [[], [], []]
      const [beyond, tracks, fences]: [RoadPiece[], number[][], number[][]] = [[], [], []]
      const { lamps, ...trees } = things.get(key) ?? { palms: [], leafy: [], lamps: [] }
      const ground = { pavements: pavements.get(key) ?? [], medians: medians.get(key) ?? [] }
      return [
        key,
        { tx, ty, roads, areas, buildings, ...ground, trees, lamps, fences, beyond, tracks },
      ]
    }),
  )

  for (const { x, y } of readPalms())
    city.get(tileKey(tileIndex(x), tileIndex(y)))?.trees.palms.push(x, y)

  const finishes = await readRoadFinishes(db)
  const roadRows = await db.all<RoadRow>(
    `SELECT ${ROAD_COLUMNS}, ST_AsGeoJSON(r.g) AS line FROM roads r JOIN city c ON ST_DWithin(c.g, r.g, ${TILE_SIZE}) ${WITH_SHOPS} ORDER BY r.id`,
  )
  for (const row of roadRows) {
    const { points, heights } = raised.get(row.id) ?? { points: pointsOf(row.line), heights: null }
    for (const [key, pieces] of clipLineToTiles(points, heights)) {
      const tile = city.get(key)
      if (tile) pieces.forEach((piece) => tile.roads.push(toRoad(row, piece, finishes.get(row.id))))
    }
  }
  for (const tile of city.values())
    for (const [dx, dy] of NEIGHBOURS)
      for (const road of city.get(tileKey(tile.tx + dx, tile.ty + dy))?.roads ?? [])
        if (road.kind !== 'path') tile.beyond.push(...nearTile(road, tile.tx, tile.ty))
  for (const { line } of await db.all<{ line: string }>(
    'SELECT ST_AsGeoJSON(g) AS line FROM tracks ORDER BY id',
  ))
    for (const [key, pieces] of clipLineToTiles(pointsOf(line), null))
      city.get(key)?.tracks.push(...pieces.map(({ points }) => points))
  const areaRows =
    await db.all<AreaRow>(`SELECT tx::INT AS tx, ty::INT AS ty, kind, ar, en, ST_AsGeoJSON(part) AS shape FROM (
      SELECT t.tx, t.ty, a.id, a.kind, a.ar, a.en, unnest(ST_Dump(ST_Intersection(a.g, t.g))).geom AS part FROM (SELECT id, kind, ar, en, g FROM areas UNION ALL SELECT id, 'cemetery', '', '', g FROM cemeteries) a JOIN grid t ON ST_Intersects(a.g, t.g))
    WHERE ST_GeometryType(part) = 'POLYGON' AND ST_Area(part) > 2 ORDER BY id`)
  for (const row of areaRows)
    city
      .get(tileKey(row.tx, row.ty))
      ?.areas.push({ kind: row.kind, name: nameOf(row), rings: ringsOf(row.shape) })
  log(`placed ${roadRows.length} roads and ${areaRows.length} area pieces on ${city.size} tiles`)

  for (const fence of await readParkFences(db))
    for (const [key, pieces] of clipLineToTiles(fence, null))
      city.get(key)?.fences.push(...pieces.map(({ points }) => points))

  const { ids } = JSON.parse(readFileSync(FILES.compounds, 'utf8')) as { ids: number[] }
  await db.run(`CREATE OR REPLACE TEMP TABLE compounds AS SELECT b.id
    FROM (SELECT id, ST_Centroid(b.g) AS middle FROM buildings b JOIN building_facts f USING (id) WHERE f.area > 9000) b
    JOIN (SELECT ST_Centroid(ST_MakePolygon(g)) AS middle FROM ways WHERE id IN (${ids.join(', ')})) w ON ST_Distance(b.middle, w.middle) < 1`)
  // The plot maker fills every block, and doesn't know that a bridge passes above some of them.
  await db.run(`CREATE OR REPLACE TEMP TABLE below_bridges AS SELECT DISTINCT b.id FROM buildings b
    JOIN (SELECT ST_Buffer(g, width / 2 + 0.6, 2) AS g FROM roads WHERE level > 0 OR id IN (${[...raised].flatMap(([id, { heights }]) => (heights.some((h) => h > 0.8) ? [id] : [])).join(', ')})) r
      ON ST_Intersects(b.g, r.g) WHERE b.source <> 'traced'`)
  const corridors = await readCorridors(db, raised)
  for (const clearing of clearings)
    for (const tile of city.values())
      if (reachesTile(clearing, tile)) tile.buildings.push(standIn(clearing))
  const squares = await db.all<{
    tx: number
    ty: number
    shape: string
  }>(`SELECT tx, ty, ST_AsGeoJSON(part) AS shape FROM (
      SELECT t.tx, t.ty, unnest(ST_Dump(ST_Intersection(s.g, t.g))).geom AS part FROM landmark_squares s JOIN grid t ON ST_Intersects(s.g, t.g))
    WHERE ST_GeometryType(part) = 'POLYGON'`)
  for (const { tx, ty, shape } of squares)
    city.get(tileKey(tx, ty))?.areas.push({ kind: 'plaza', name: null, rings: ringsOf(shape) })
  const tombs =
    await db.all<BuildingRow>(`SELECT floor(ST_X(ST_Centroid(g)) / ${TILE_SIZE})::INT AS tx, floor(ST_Y(ST_Centroid(g)) / ${TILE_SIZE})::INT AS ty, id,
      'detected' AS source, 'monument' AS kind, 'modern' AS style, '' AS ar, '' AS en, NULL::DOUBLE AS height, area, false AS main_road, false AS military,
      NULL::VARCHAR AS municipality, false AS compound, false AS landmark, true AS tomb, ST_AsGeoJSON(g) AS shape FROM found_tombs ORDER BY id`)
  const columns = grid.map((t) => t.tx)
  const files = new Map<string, Buffer>()
  const fabric = new FabricGrid(grid)
  const far = new FarCity()
  const hash = createHash('sha256')
  const tileName = (key: string): string => `tiles/${key}.bin`
  for (let from = Math.min(...columns); from <= Math.max(...columns); from += COLUMNS_AT_ONCE) {
    const rows = await db.all<BuildingRow>(`SELECT * FROM (
        SELECT floor(ST_X(ST_Centroid(b.g)) / ${TILE_SIZE})::INT AS tx, floor(ST_Y(ST_Centroid(b.g)) / ${TILE_SIZE})::INT AS ty, b.id,
          b.source, b.kind, t.style, b.ar, b.en, b.height, f.area, f.main_road, f.military, f.municipality, ST_AsGeoJSON(b.g) AS shape,
          b.id IN (SELECT id FROM compounds) AS compound, b.id IN (SELECT id FROM landmark_buildings) AS landmark, b.id IN (SELECT id FROM cemetery_buildings) AS tomb
        FROM buildings b JOIN building_facts f USING (id) JOIN building_style t USING (id) WHERE ST_GeometryType(b.g) = 'POLYGON' AND b.id NOT IN (SELECT id FROM below_bridges)
          AND b.id NOT IN (SELECT id FROM landmark_courts) AND b.id NOT IN (SELECT id FROM cemetery_buildings WHERE source = 'plot'))
      WHERE tx >= ${from} AND tx < ${from + COLUMNS_AT_ONCE} ORDER BY id`)
    rows.push(...tombs.filter(({ tx }) => tx >= from && tx < from + COLUMNS_AT_ONCE))
    for (const found of rows) {
      const parts = corrections.parts.get(found.id)
      // A height of 0 on the map means that nothing stands there: the outline only holds the parts of a monument.
      if (found.height === 0 && !parts && !found.landmark) continue
      const row = { ...found, height: corrections.heights.get(found.id) ?? found.height }
      const building = row.compound
        ? toOuterWall(row, fences)
        : parts
          ? inParts(row, parts)
          : withPassages(row, corridors.get(row.id))
      const tile = city.get(tileKey(row.tx, row.ty))
      if (!tile) continue
      tile.buildings.push(building)
      fabric.add(building)
      // A landmark keeps its own model from any distance.
      if (row.area >= SMALLEST_FAR && !row.compound && !row.landmark)
        far.add(row.tx, row.ty, building)
    }
    for (const [key, tile] of city) {
      if (tile.tx < from || tile.tx >= from + COLUMNS_AT_ONCE) continue
      files.set(tileName(key), gzipSync(encodeTile(tile), { level: 9 }))
      city.delete(key)
    }
  }
  log(`packed ${files.size} tiles`)

  far.files().forEach((bytes, name) => files.set(name, bytes))
  files.set('overview.bin', gzipSync(encodeTile(await readOverview(db, raised)), { level: 9 }))
  files.set('fabric.bin', gzipSync(fabric.bytes(), { level: 9 }))
  files.set('districts.json', Buffer.from(JSON.stringify(await readDistricts(db))))
  files.set('landmarks.json', Buffer.from(JSON.stringify(landmarks)))
  files.set('places.json', Buffer.from(JSON.stringify(await readStartingPlaces(db))))
  files.set('signals.json', Buffer.from(JSON.stringify(await readSignals(db))))
  for (const [name, bytes] of [...files].sort(([a], [b]) => (a < b ? -1 : 1)))
    hash.update(name).update(bytes)
  const build = hash.digest('hex').slice(0, 10)

  rmSync(FILES.world, { recursive: true, force: true })
  mkdirSync(`${FILES.world}${build}/tiles`, { recursive: true })
  mkdirSync(`${FILES.world}${build}/far`)
  for (const [name, bytes] of files) writeFileSync(`${FILES.world}${build}/${name}`, bytes)
  const manifest: Manifest = {
    formatVersion: TILE_FORMAT_VERSION,
    build,
    tileSize: TILE_SIZE,
    mapDate: statSync(FILES.pbf).mtime.toISOString().slice(0, 10),
    tiles: toRuns(grid).map(({ row, first, count }) => ({ ty: row, tx: first, count })),
    fabric: fabric.layout,
    far: toRuns(far.places()).map(({ row, first, count }) => ({ cy: row, cx: first, count })),
  }
  writeFileSync(`${FILES.world}manifest.json`, JSON.stringify(manifest))

  for (const folder of ['tiles', 'far']) {
    const sizes = [...files]
      .filter(([name]) => name.startsWith(`${folder}/`))
      .map(([, bytes]) => bytes.length)
    const total = sizes.reduce((a, b) => a + b, 0)
    log(
      `wrote ${sizes.length} ${folder}: ${(total / 1e6).toFixed(2)} MB, largest ${(Math.max(...sizes) / 1000).toFixed(1)} KB`,
    )
  }
  for (const name of [
    'overview.bin',
    'fabric.bin',
    'districts.json',
    'landmarks.json',
    'places.json',
    'signals.json',
  ])
    log(`  ${name}: ${((files.get(name)?.length ?? 0) / 1000).toFixed(0)} KB`)
}

/** Metres. Narrower water is a canal, with its own shallow banks. */
const RIVER_WIDTH = 40

/** The whole city with only main roads, water and large green areas. Drawn first, and in 3D also far away. The river needs a precise edge, because people ride along it. */
async function readOverview(db: Database, raised: ReadonlyMap<string, RaisedLine>): Promise<Tile> {
  const roads =
    await db.all<RoadRow>(`SELECT ${ROAD_COLUMNS}, ST_AsGeoJSON(ST_Simplify(r.g, 3)) AS line FROM roads r JOIN city c ON ST_DWithin(c.g, r.g, 1500) ${WITH_SHOPS}
    WHERE r.kind IN ('motorway', 'trunk', 'primary', 'secondary', 'tertiary') ORDER BY r.id`)
  // The map cuts the Tigris into pieces. They are joined here, otherwise every cut gets a bank across the river.
  const areas = await db.all<AreaRow>(`WITH large AS (
      SELECT a.*, a.kind = 'water' AND 2 * ST_Area(a.g) / ST_Perimeter(a.g) > ${RIVER_WIDTH} AS wide
      FROM areas a JOIN city c ON ST_DWithin(c.g, a.g, 1500)
      WHERE ST_Area(a.g) > CASE a.kind WHEN 'water' THEN 4000 WHEN 'park' THEN 9000 ELSE 40000 END),
    joined AS (
      SELECT id, kind, ar, en, g FROM large WHERE NOT wide
      UNION ALL
      SELECT 0, 'water', '', '', unnest(ST_Dump(ST_Union_Agg(g))).geom FROM large WHERE wide)
    SELECT 0 AS tx, 0 AS ty, kind, ar, en, ST_AsGeoJSON(ST_SimplifyPreserveTopology(g, CASE kind WHEN 'water' THEN 1 ELSE 4 END)) AS shape
    FROM joined ORDER BY id, ST_XMin(g), ST_YMin(g)`)
  return {
    tx: 0,
    ty: 0,
    buildings: [],
    pavements: [],
    ...NOTHING_PLANTED,
    beyond: [],
    tracks: [],
    roads: roads.map((row) =>
      toRoad(row, raised.get(row.id) ?? { points: pointsOf(row.line), heights: null }),
    ),
    areas: areas.map((row) => ({ kind: row.kind, name: nameOf(row), rings: ringsOf(row.shape) })),
  }
}

/** Collects every building as a box, for looking at the city from far away. */
class FarCity {
  private readonly chunks = new Map<string, { cx: number; cy: number; tiles: FarBox[][] }>()

  add(tx: number, ty: number, building: Building): void {
    for (const block of blocksOf(building)) this.addBlock(tx, ty, block)
  }

  private addBlock(tx: number, ty: number, { kind, style, rings, height }: Building): void {
    const [cx, cy] = [chunkIndex(tx), chunkIndex(ty)]
    const key = `${cx}_${cy}`
    let chunk = this.chunks.get(key)
    if (!chunk) {
      chunk = { cx, cy, tiles: Array.from({ length: TILES_PER_CHUNK ** 2 }, () => []) }
      this.chunks.set(key, chunk)
    }
    const outline = rings[0] ?? []
    const { roof, wall } = buildingLook(kind, style, outline)
    chunk.tiles[tileInChunk(tx, ty)]?.push({ ...boxAround(outline), height, roof, wall })
  }

  places(): { tx: number; ty: number }[] {
    return [...this.chunks.values()]
      .map(({ cx, cy }) => ({ tx: cx, ty: cy }))
      .sort((a, b) => a.ty - b.ty || a.tx - b.tx)
  }

  files(): Map<string, Buffer> {
    return new Map(
      [...this.chunks].map(([key, chunk]) => [
        `far/${key}.bin`,
        gzipSync(encodeFar(chunk), { level: 9 }),
      ]),
    )
  }
}

interface Run {
  readonly row: number
  readonly first: number
  count: number
}

function toRuns(grid: readonly { tx: number; ty: number }[]): Run[] {
  const runs: Run[] = []
  for (const { tx, ty } of grid) {
    const last = runs.at(-1)
    if (last && last.row === ty && last.first + last.count === tx) last.count++
    else runs.push({ row: ty, first: tx, count: 1 })
  }
  return runs
}
