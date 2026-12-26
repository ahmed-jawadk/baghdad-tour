import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import {
  encodeTile,
  TILE_FORMAT_VERSION,
  TILE_SIZE,
  tileKey,
  type AreaKind,
  type AreaPiece,
  type Building,
  type BuildingKind,
  type BuildingSource,
  type PlaceName,
  type RoadKind,
  type RoadPiece,
  type Tile,
} from '../../src/shared/tile.ts'
import type { Manifest, TileRun } from '../../src/shared/world.ts'
import { FILES } from '../config.ts'
import { clipLineToTiles } from '../lib/clip.ts'
import type { Database } from '../lib/db.ts'
import { FabricGrid } from '../lib/fabric.ts'
import { estimateHeight } from '../lib/heights.ts'
import { log } from '../lib/log.ts'
import { seededRandom, seedFromPosition } from '../../src/shared/random.ts'
import { readDistricts, readStartingPlaces } from './places.ts'

interface RoadRow {
  readonly kind: RoadKind
  readonly oneway: boolean
  readonly bridge: boolean
  readonly tunnel: boolean
  readonly link: boolean
  readonly restricted: boolean
  readonly level: number
  readonly width: number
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
  readonly tx: number
  readonly ty: number
  readonly source: BuildingSource
  readonly kind: BuildingKind
  readonly ar: string
  readonly en: string
  readonly height: number | null
  readonly area: number
  readonly main_road: boolean
  readonly military: boolean
  readonly municipality: string | null
  readonly shape: string
}

/** Only public places keep their name on the map. */
const NAMED_KINDS: readonly BuildingKind[] = ['worship', 'school', 'health', 'hotel', 'civic']
const COLUMNS_AT_ONCE = 12
/** Kerbs and plinths are sometimes mapped as very low buildings. */
const LOWEST = 0.5

const nameOf = (row: { ar: string; en: string }): PlaceName | null =>
  row.ar || row.en ? { ar: row.ar, en: row.en } : null
/** GeoJSON repeats the first point at the end of a ring. We leave it out. */
const ringsOf = (shape: string): number[][] =>
  (JSON.parse(shape) as { coordinates: number[][][] }).coordinates.map((ring) =>
    ring.slice(0, -1).flat(),
  )

function toRoad(row: RoadRow, points: readonly number[]): RoadPiece {
  const { kind, oneway, bridge, tunnel, link, restricted, level, width } = row
  return { kind, oneway, bridge, tunnel, link, restricted, level, width, name: nameOf(row), points }
}

function toBuilding(row: BuildingRow): Building {
  const rings = ringsOf(row.shape)
  let kind = row.kind
  if (row.military) kind = 'restricted'
  else if (row.source !== 'traced' && row.area <= 550) kind = row.main_road ? 'shop' : 'house'
  const chance = seededRandom(seedFromPosition(rings[0]?.[0] ?? 0, rings[0]?.[1] ?? 0))()
  const known = row.height !== null && row.height > 0 && row.height < 260
  return {
    kind,
    source: row.source,
    heightEstimated: !known,
    rings,
    height: known
      ? Math.max(LOWEST, row.height as number)
      : estimateHeight({
          kind,
          area: row.area,
          mainRoad: row.main_road,
          municipality: row.municipality,
          chance,
        }),
    name: NAMED_KINDS.includes(kind) ? nameOf(row) : null,
  }
}

const ROAD_COLUMNS =
  'r.kind, r.oneway, r.bridge, r.tunnel, r.link, r.restricted, r.level, r.width, r.ar, r.en'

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
  const city = new Map(
    grid.map(({ tx, ty }) => [
      tileKey(tx, ty),
      { tx, ty, roads: [] as RoadPiece[], areas: [] as AreaPiece[], buildings: [] as Building[] },
    ]),
  )

  const roadRows = await db.all<RoadRow>(
    `SELECT ${ROAD_COLUMNS}, ST_AsGeoJSON(r.g) AS line FROM roads r JOIN city c ON ST_DWithin(c.g, r.g, ${TILE_SIZE}) ORDER BY r.id`,
  )
  for (const row of roadRows) {
    for (const [key, pieces] of clipLineToTiles(
      (JSON.parse(row.line) as { coordinates: number[][] }).coordinates.flat(),
    )) {
      const tile = city.get(key)
      if (tile) pieces.forEach((points) => tile.roads.push(toRoad(row, points)))
    }
  }
  const areaRows =
    await db.all<AreaRow>(`SELECT tx::INT AS tx, ty::INT AS ty, kind, ar, en, ST_AsGeoJSON(part) AS shape FROM (
      SELECT t.tx, t.ty, a.id, a.kind, a.ar, a.en, unnest(ST_Dump(ST_Intersection(a.g, t.g))).geom AS part FROM areas a JOIN grid t ON ST_Intersects(a.g, t.g))
    WHERE ST_GeometryType(part) = 'POLYGON' AND ST_Area(part) > 2 ORDER BY id`)
  for (const row of areaRows)
    city
      .get(tileKey(row.tx, row.ty))
      ?.areas.push({ kind: row.kind, name: nameOf(row), rings: ringsOf(row.shape) })
  log(`placed ${roadRows.length} roads and ${areaRows.length} area pieces on ${city.size} tiles`)

  const columns = grid.map((t) => t.tx)
  const files = new Map<string, Buffer>()
  const fabric = new FabricGrid(grid)
  const hash = createHash('sha256')
  const tileName = (key: string): string => `tiles/${key}.bin`
  for (let from = Math.min(...columns); from <= Math.max(...columns); from += COLUMNS_AT_ONCE) {
    const rows = await db.all<BuildingRow>(`SELECT * FROM (
        SELECT floor(ST_X(ST_Centroid(b.g)) / ${TILE_SIZE})::INT AS tx, floor(ST_Y(ST_Centroid(b.g)) / ${TILE_SIZE})::INT AS ty, b.id,
          b.source, b.kind, b.ar, b.en, b.height, f.area, f.main_road, f.military, f.municipality, ST_AsGeoJSON(b.g) AS shape
        FROM buildings b JOIN building_facts f USING (id) WHERE ST_GeometryType(b.g) = 'POLYGON')
      WHERE tx >= ${from} AND tx < ${from + COLUMNS_AT_ONCE} ORDER BY id`)
    for (const row of rows) {
      const building = toBuilding(row)
      city.get(tileKey(row.tx, row.ty))?.buildings.push(building)
      fabric.add(building)
    }
    for (const [key, tile] of city) {
      if (tile.tx < from || tile.tx >= from + COLUMNS_AT_ONCE) continue
      files.set(tileName(key), gzipSync(encodeTile(tile), { level: 9 }))
      city.delete(key)
    }
  }
  log(`packed ${files.size} tiles`)

  files.set('overview.bin', gzipSync(encodeTile(await readOverview(db)), { level: 9 }))
  files.set('fabric.bin', gzipSync(fabric.bytes(), { level: 9 }))
  files.set('districts.json', Buffer.from(JSON.stringify(await readDistricts(db))))
  files.set('places.json', Buffer.from(JSON.stringify(await readStartingPlaces(db))))
  for (const [name, bytes] of [...files].sort(([a], [b]) => (a < b ? -1 : 1)))
    hash.update(name).update(bytes)
  const build = hash.digest('hex').slice(0, 10)

  rmSync(FILES.world, { recursive: true, force: true })
  mkdirSync(`${FILES.world}${build}/tiles`, { recursive: true })
  for (const [name, bytes] of files) writeFileSync(`${FILES.world}${build}/${name}`, bytes)
  const manifest: Manifest = {
    formatVersion: TILE_FORMAT_VERSION,
    build,
    tileSize: TILE_SIZE,
    mapDate: statSync(FILES.pbf).mtime.toISOString().slice(0, 10),
    tiles: toRuns(grid),
    fabric: fabric.layout,
  }
  writeFileSync(`${FILES.world}manifest.json`, JSON.stringify(manifest))

  const sizes = [...files]
    .filter(([name]) => name.startsWith('tiles/'))
    .map(([, bytes]) => bytes.length)
  const megabytes = (n: number): string => (n / 1e6).toFixed(2)
  log(
    `wrote ${readdirSync(`${FILES.world}${build}/tiles`).length} tiles: ${megabytes(sizes.reduce((a, b) => a + b, 0))} MB, largest ${(Math.max(...sizes) / 1000).toFixed(1)} KB`,
  )
  for (const name of ['overview.bin', 'fabric.bin', 'districts.json', 'places.json'])
    log(`  ${name}: ${((files.get(name)?.length ?? 0) / 1000).toFixed(0)} KB`)
}

/** The whole city with only main roads, water and large green areas. The map draws this first. */
async function readOverview(db: Database): Promise<Tile> {
  const roads =
    await db.all<RoadRow>(`SELECT ${ROAD_COLUMNS}, ST_AsGeoJSON(ST_Simplify(r.g, 3)) AS line FROM roads r JOIN city c ON ST_DWithin(c.g, r.g, 1500)
    WHERE r.kind IN ('motorway', 'trunk', 'primary', 'secondary', 'tertiary') ORDER BY r.id`)
  const areas =
    await db.all<AreaRow>(`SELECT 0 AS tx, 0 AS ty, a.kind, a.ar, a.en, ST_AsGeoJSON(ST_SimplifyPreserveTopology(a.g, 4)) AS shape FROM areas a JOIN city c ON ST_DWithin(c.g, a.g, 1500)
    WHERE ST_Area(a.g) > CASE a.kind WHEN 'water' THEN 4000 WHEN 'park' THEN 9000 ELSE 40000 END ORDER BY a.id`)
  return {
    tx: 0,
    ty: 0,
    buildings: [],
    roads: roads.map((row) =>
      toRoad(row, (JSON.parse(row.line) as { coordinates: number[][] }).coordinates.flat()),
    ),
    areas: areas.map((row) => ({ kind: row.kind, name: nameOf(row), rings: ringsOf(row.shape) })),
  }
}

function toRuns(grid: readonly { tx: number; ty: number }[]): TileRun[] {
  const runs: { ty: number; tx: number; count: number }[] = []
  for (const { tx, ty } of grid) {
    const last = runs.at(-1)
    if (last && last.ty === ty && last.tx + last.count === tx) last.count++
    else runs.push({ ty, tx, count: 1 })
  }
  return runs
}
