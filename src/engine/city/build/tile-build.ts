import { LAYERS } from '@/config/city.ts'
import { plantStreetTrees, plantTrees, type Tree } from '@/engine/world/planting.ts'
import { CHUNK_SIZE, type FarBox, type FarChunk } from '@/shared/far.ts'
import { TILE_SIZE, type AreaPiece, type PlaceName, type Tile } from '@/shared/tile.ts'
import { BoxWriter, NUMBERS_PER_BOX } from './box-writer.ts'
import { BuildingBuilder } from './buildings.ts'
import { addAreas, addPavements, addRoads, onTileBorder } from './ground.ts'
import { buffersOf, MeshWriter, type MeshData } from './mesh-writer.ts'
import { addBridges, addSunken } from './structures.ts'
import { buildWater, type WaterMeshes } from './water.ts'
import { buildRideData, type RideData } from '@/engine/ride/ride-data.ts'
import { buffersOfGrid } from '@/engine/ride/segment-grid.ts'

/** Outlines and heights of buildings, so the camera can stay out of them. */
export interface Footprints {
  readonly heights: Float32Array<ArrayBuffer>
  /** Where the outline of each building starts in `points`, plus one last entry for the end. */
  readonly starts: Uint32Array<ArrayBuffer>
  readonly points: Float32Array<ArrayBuffer>
}

export interface NamedStreet {
  readonly name: PlaceName
  readonly points: readonly number[]
  readonly width: number
}

/** Everything the graphics card needs for one detailed square of the city. */
export interface TileMeshes {
  readonly tx: number
  readonly ty: number
  readonly buildings: MeshData | null
  readonly ground: MeshData | null
  readonly boxes: Float32Array<ArrayBuffer>
  /** Bridge piers, drawn before the ground opens above the river. */
  readonly piers: Float32Array<ArrayBuffer>
  readonly sunken: {
    readonly floor: MeshData
    readonly walls: MeshData
    readonly openings: MeshData
  } | null
  /** Four numbers for each tree: x, z, size and turn. */
  readonly trees: Float32Array<ArrayBuffer>
  readonly palms: Float32Array<ArrayBuffer>
  readonly footprints: Footprints
  readonly streets: readonly NamedStreet[]
  /** Streets and walls for the motorcycle. */
  readonly ride: RideData
}

const finish = (mesh: MeshWriter): MeshData | null => (mesh.empty ? null : mesh.finish())

/** The river comes from the overview file in one piece. In a tile, only ponds that lie completely inside are drawn. */
const isPond = ({ rings }: AreaPiece): boolean => !(rings[0] ?? []).some(onTileBorder)

export function buildTile(tile: Tile): TileMeshes {
  const [x0, y0] = [tile.tx * TILE_SIZE, tile.ty * TILE_SIZE]
  const writer = (): MeshWriter => new MeshWriter(x0, y0)

  /** Everything that a wall or a line may have to open for. */
  const around = [...tile.roads, ...tile.beyond]
  const buildings = writer()
  const boxes = new BoxWriter(x0, y0)
  const piers = new BoxWriter(x0, y0)
  new BuildingBuilder(tile, buildings, boxes).buildAll()
  addBridges(buildings, piers, tile, around)

  const ground = writer()
  addAreas(
    ground,
    tile.areas.filter((a) => a.kind !== 'water' || isPond(a)),
    LAYERS.areas,
  )
  addRoads(ground, tile.roads, around)
  addPavements(ground, tile.pavements)

  const sunken = { floor: writer(), walls: writer(), openings: writer(), railings: buildings }
  addSunken(sunken, tile.roads, around)

  const trees = [...plantTrees(tile), ...plantStreetTrees(tile)]
  const placed = (palm: boolean): Float32Array<ArrayBuffer> =>
    new Float32Array(
      trees
        .filter((t) => t.palm === palm)
        .flatMap(({ x, y, radius, turn }: Tree) => [x - x0, y0 - y, radius, turn]),
    )
  return {
    tx: tile.tx,
    ty: tile.ty,
    buildings: finish(buildings),
    ground: finish(ground),
    boxes: boxes.finish(),
    piers: piers.finish(),
    sunken: sunken.floor.empty
      ? null
      : {
          floor: sunken.floor.finish(),
          walls: sunken.walls.finish(),
          openings: sunken.openings.finish(),
        },
    trees: placed(false),
    palms: placed(true),
    footprints: footprintsOf(tile),
    ride: buildRideData(tile, trees, piers.outlines),
    streets: tile.roads.flatMap(({ name, points, width, level }) =>
      name && level >= 0 ? [{ name, points, width }] : [],
    ),
  }
}

function footprintsOf({ buildings }: Tile): Footprints {
  const starts = [0]
  const points: number[] = []
  for (const { rings } of buildings) {
    points.push(...(rings[0] ?? []))
    starts.push(points.length)
  }
  return {
    heights: new Float32Array(buildings.map((b) => b.height)),
    starts: new Uint32Array(starts),
    points: new Float32Array(points),
  }
}

/** The whole city with only main roads, large green areas and all water. */
export interface OverviewMeshes {
  readonly ground: MeshData
  readonly water: WaterMeshes
}

export function buildOverview(overview: Tile): OverviewMeshes {
  const ground = new MeshWriter(0, 0)
  addAreas(
    ground,
    overview.areas.filter((a) => a.kind !== 'water'),
    LAYERS.far,
  )
  addRoads(ground, overview.roads, null)
  return { ground: ground.finish(), water: buildWater(overview.areas) }
}

/** How much of a building you see from far away. */
const sizeOf = ({ length, depth, height }: FarBox): number => length * depth + length * height

/**
 * Eight numbers for each far building: x, z, length, depth, height, turn, tile inside the chunk, both colours.
 * The largest come first, so that far squares can leave out the end of the list.
 */
export function buildFar({ cx, cy, tiles }: FarChunk): Float32Array<ArrayBuffer> {
  const [x0, y0] = [cx * CHUNK_SIZE, cy * CHUNK_SIZE]
  const all = tiles
    .flatMap((boxes, tile) => boxes.map((box) => ({ box, tile })))
    .sort((a, b) => sizeOf(b.box) - sizeOf(a.box))
  const out = new Float32Array(all.length * NUMBERS_PER_BOX)
  all.forEach(({ box: { x, y, length, depth, height, turn, roof, wall }, tile }, i) => {
    const colours = roof * 16 + wall
    out.set([x - x0, y0 - y, length, depth, height, turn, tile, colours], i * NUMBERS_PER_BOX)
  })
  return out
}

export function buffersOfTile(tile: TileMeshes): ArrayBuffer[] {
  return [
    ...buffersOf(tile.buildings),
    ...buffersOf(tile.ground),
    ...buffersOf(tile.sunken?.floor ?? null),
    ...buffersOf(tile.sunken?.walls ?? null),
    ...buffersOf(tile.sunken?.openings ?? null),
    tile.boxes.buffer,
    tile.piers.buffer,
    tile.trees.buffer,
    tile.palms.buffer,
    tile.footprints.heights.buffer,
    tile.footprints.starts.buffer,
    tile.footprints.points.buffer,
    ...buffersOfGrid(tile.ride.roads),
    ...buffersOfGrid(tile.ride.walls),
  ]
}
