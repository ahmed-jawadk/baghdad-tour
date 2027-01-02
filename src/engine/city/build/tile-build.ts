import { LAYERS } from '@/config/city.ts'
import {
  plantMapped,
  plantMedians,
  plantStreetTrees,
  plantTrees,
  type Tree,
} from '@/engine/world/planting.ts'
import { CHUNK_SIZE, NUMBERS_PER_FAR_BOX, type FarBox, type FarChunk } from '@/shared/far.ts'
import { blocksOf } from '@/shared/blocks.ts'
import { TILE_SIZE, type AreaPiece, type PlaceName, type Tile } from '@/shared/tile.ts'
import { BoxWriter } from './box-writer.ts'
import { BuildingBuilder } from './buildings.ts'
import { Dresser } from './dress.ts'
import { footprintsOf, type Footprints } from './footprints.ts'
import { addAreas, addMedians, addPavements, addRoads, addWalks, onTileBorder } from './ground.ts'
import { addGraves, layOutGraves } from './graves.ts'
import { addLampPosts } from './lamp-posts.ts'
import { layOutLots, type Lot } from './lots.ts'
import { buffersOf, MeshWriter, type MeshData } from './mesh-writer.ts'
import { addPromenadePavements, addTracks, layOutPromenades } from './promenade.ts'
import { buildProps, bushesOf } from './props/build-props.ts'
import { addCableLamps } from './props/cable-lamps.ts'
import { layOutProps } from './props/lay-out-props.ts'
import { modelledBridges } from './railings.ts'
import { isBelowMiddle } from './new-concrete.ts'
import { addParkFences, isOnFence } from './park-fence.ts'
import { addBridges, addSunken } from './structures.ts'
import { buildWater, type WaterMeshes } from './water.ts'
import { buildRideData, type RideData } from '@/engine/ride/ride-data.ts'
import { buffersOfGrid } from '@/engine/ride/segment-grid.ts'
import { buffersOfLinks, buildLinks, type RoadLinks } from '@/engine/traffic/road-links.ts'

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
  /** Small parts that are only worth drawing close to the camera. */
  readonly fine: Float32Array<ArrayBuffer>
  /** Lamps, planters, tables and goods. Only the finished streets have them. */
  readonly props: MeshData | null
  /** Iron bars that you can look through. */
  readonly railings: Float32Array<ArrayBuffer>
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
  /** The same streets for everybody else, from junction to junction. */
  readonly links: RoadLinks
}

const finish = (mesh: MeshWriter): MeshData | null => (mesh.empty ? null : mesh.finish())

/** The river comes from the overview file in one piece. In a tile, only ponds that lie completely inside are drawn. */
const isPond = ({ rings }: AreaPiece): boolean => !(rings[0] ?? []).some(onTileBorder)

/** Tiles or grass behind a garden wall. */
const yardGround = ({ yard }: Lot): AreaPiece[] =>
  yard ? [{ kind: yard.garden ? 'park' : 'plaza', name: null, rings: [yard.ground] }] : []

/** What the picture and the ride have in common, so the motorcycle always meets the city that you see. */
function plan(mapped: Tile) {
  const whole = layOutLots(mapped)
  // Famous places have their own models. Their neighbours still have to know that something stands there.
  const lots = whole.filter(({ building }) => !building.landmark)
  // Houses behind a garden wall are smaller than their plot.
  const tile = { ...mapped, buildings: lots.map((lot) => lot.building) }
  /** Everything that a wall or a line may have to open for. */
  const around = [...tile.roads, ...tile.beyond]
  const [x0, y0] = [tile.tx * TILE_SIZE, tile.ty * TILE_SIZE]
  const buildings = new MeshWriter(x0, y0)
  const piers = new BoxWriter(x0, y0)
  // The whole tile, because a famous bridge brings its own piers.
  addBridges(buildings, piers, mapped, around)
  // Trees of the street and of parks look at whole plots, so that none of them stands on a garden wall.
  const trees = [
    ...plantMapped(mapped),
    ...plantMedians(mapped),
    ...plantTrees(mapped),
    ...plantStreetTrees(mapped),
    ...lots.flatMap(({ yard }) => yard?.tree ?? []),
  ].filter(({ x, y }) => !isBelowMiddle(x, y, around) && !isOnFence(x, y, mapped.fences))
  const graves = layOutGraves(mapped, around, trees)
  const promenades = layOutPromenades(tile)
  const dresser = new Dresser(tile, whole)
  const props = layOutProps(tile, lots, promenades, dresser)
  const models = modelledBridges(mapped.buildings)
  const planned = { lots, tile, around, buildings, piers, trees, graves }
  return { ...planned, promenades, dresser, props, models }
}

const rideOf = ({ tile, trees, piers, ...city }: ReturnType<typeof plan>): RideData =>
  buildRideData(tile, trees, piers.outlines, city)

/** Only the streets and walls of a tile, without anything to look at. The road test rides through the whole city. */
export const buildRide = (mapped: Tile): RideData => rideOf(plan(mapped))

export function buildTile(mapped: Tile): TileMeshes {
  const planned = plan(mapped)
  const { lots, tile, around, buildings, piers, promenades, dresser } = planned
  const trees = [...planned.trees, ...bushesOf(planned.props)]
  const [x0, y0] = [tile.tx * TILE_SIZE, tile.ty * TILE_SIZE]
  const writer = (): MeshWriter => new MeshWriter(x0, y0)

  const [boxes, fine, railings] = [0, 1, 2].map(() => new BoxWriter(x0, y0)) as [
    BoxWriter,
    BoxWriter,
    BoxWriter,
  ]
  new BuildingBuilder(lots, dresser, buildings, { boxes, fine, railings }).buildAll()
  addLampPosts(boxes, tile.lamps)
  addParkFences({ boxes, fine, railings }, tile.fences)
  addGraves(boxes, fine, planned.graves)
  const props = writer()
  buildProps(planned.props, { mesh: props, boxes: fine })
  addCableLamps(props, promenades, lots)

  const ground = writer()
  addAreas(
    ground,
    [...tile.areas.filter((a) => a.kind !== 'water' || isPond(a)), ...lots.flatMap(yardGround)],
    LAYERS.areas,
  )
  addRoads(ground, tile.roads, around)
  addPavements(ground, tile.pavements, around)
  addMedians(ground, tile.medians, around)
  addWalks(ground, lots)
  addPromenadePavements(ground, promenades)
  addTracks(ground, tile)

  const sunken = { floor: writer(), walls: writer(), openings: writer(), railings: buildings }
  addSunken(sunken, tile.roads, around)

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
    fine: fine.finish(),
    props: finish(props),
    railings: railings.finish(),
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
    footprints: footprintsOf(
      tile.buildings
        .flatMap(blocksOf)
        .map(({ rings, height }) => ({ outline: rings[0] ?? [], height })),
    ),
    ride: rideOf(planned),
    links: buildLinks(mapped),
    streets: tile.roads.flatMap(({ name, points, width, level }) =>
      name && level >= 0 ? [{ name, points, width }] : [],
    ),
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
  const out = new Float32Array(all.length * NUMBERS_PER_FAR_BOX)
  all.forEach(({ box: { x, y, length, depth, height, turn, roof, wall }, tile }, i) => {
    const colours = roof * 16 + wall
    out.set([x - x0, y0 - y, length, depth, height, turn, tile, colours], i * NUMBERS_PER_FAR_BOX)
  })
  return out
}

export function buffersOfTile(tile: TileMeshes): ArrayBuffer[] {
  return [
    ...buffersOf(tile.buildings),
    ...buffersOf(tile.ground),
    ...buffersOf(tile.props),
    ...buffersOf(tile.sunken?.floor ?? null),
    ...buffersOf(tile.sunken?.walls ?? null),
    ...buffersOf(tile.sunken?.openings ?? null),
    tile.boxes.buffer,
    tile.fine.buffer,
    tile.railings.buffer,
    tile.piers.buffer,
    tile.trees.buffer,
    tile.palms.buffer,
    tile.footprints.heights.buffer,
    tile.footprints.starts.buffer,
    tile.footprints.points.buffer,
    ...buffersOfGrid(tile.ride.roads),
    ...buffersOfGrid(tile.ride.walls),
    ...buffersOfLinks(tile.links),
  ]
}
