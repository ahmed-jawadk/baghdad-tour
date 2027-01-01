import { AREA_COLOURS, COLOURS, DIRT_ROADS, MAIN_ROADS } from '@/config/map.ts'
import { TILE_SIZE, type RoadPiece, type Tile } from '@/shared/tile.ts'
import { PathsByColour, trace, type ColouredPath } from './paths.ts'

export interface RoadPath extends ColouredPath {
  readonly width: number
  /** Bigger numbers stay visible when zoomed out. */
  readonly minimumPixels: number
  readonly pavement: boolean
}

export interface GroundShapes {
  readonly areas: readonly ColouredPath[]
  readonly water: Path2D
  readonly roads: readonly RoadPath[]
  readonly bridges: readonly RoadPath[]
  readonly lanes: Path2D
  readonly bridgeLanes: Path2D
  /** Dark openings where a road goes under the ground. */
  readonly tunnelMouths: Path2D
}

const LANE_MARKS_FROM_WIDTH = 7

function roadColour({ kind }: RoadPiece): string {
  if (kind === 'motorway' || kind === 'tertiary' || MAIN_ROADS.includes(kind))
    return COLOURS.asphalt
  if (DIRT_ROADS.includes(kind)) return COLOURS.dirt
  return kind === 'pedestrian' || kind === 'promenade' ? COLOURS.paving : COLOURS.street
}

function minimumPixels({ kind }: RoadPiece): number {
  if (kind === 'motorway' || kind === 'trunk') return 1.8
  if (MAIN_ROADS.includes(kind)) return 1.2
  return kind === 'tertiary' || kind === 'street' ? 0.6 : 0.3
}

class RoadGroups {
  private readonly groups = new Map<string, RoadPath>()

  add(road: RoadPiece): void {
    const colour = roadColour(road)
    const width = Math.round(road.width * 2) / 2
    const key = `${colour}|${width}|${minimumPixels(road)}`
    let group = this.groups.get(key)
    if (!group) {
      const pavement = !DIRT_ROADS.includes(road.kind) && road.kind !== 'service'
      group = { path: new Path2D(), colour, width, minimumPixels: minimumPixels(road), pavement }
      this.groups.set(key, group)
    }
    trace(group.path, road.points, { close: false })
  }

  /** Main roads last, so they lie on top at junctions. */
  list(): RoadPath[] {
    return [...this.groups.values()].sort((a, b) => a.minimumPixels - b.minimumPixels)
  }
}

const onTileBorder = (value: number): boolean =>
  Math.abs(value / TILE_SIZE - Math.round(value / TILE_SIZE)) * TILE_SIZE < 0.1

/** Draws the first metres of a tunnel, at both ends. A tunnel that only crosses a tile border has no opening there. */
function addMouths(path: Path2D, { points, width }: RoadPiece): void {
  const last = points.length - 2
  for (const [end, next] of [
    [0, 2],
    [last, last - 2],
  ] as const) {
    const [x = 0, y = 0] = points.slice(end, end + 2)
    const [nx = 0, ny = 0] = points.slice(next, next + 2)
    const length = Math.hypot(nx - x, ny - y)
    if (length < 1 || onTileBorder(x) || onTileBorder(y)) continue
    const [east, north] = [(nx - x) / length, (ny - y) / length]
    const [half, depth] = [width / 2, width * 0.55]
    path.moveTo(x - north * half, y + east * half)
    path.lineTo(x + north * half, y - east * half)
    path.lineTo(x + north * half + east * depth, y - east * half + north * depth)
    path.lineTo(x - north * half + east * depth, y + east * half + north * depth)
    path.closePath()
  }
}

/** Everything flat: green areas, water, roads and lane marks. Tunnels are left out, because you can't see them from above, but their openings are drawn. */
export function buildGround(tile: Tile): GroundShapes {
  const areas = new PathsByColour()
  const water = new Path2D()
  for (const { kind, rings } of tile.areas) {
    const path = kind === 'water' ? water : areas.get(AREA_COLOURS[kind])
    rings.forEach((ring) => trace(path, ring))
  }
  for (const rings of tile.medians)
    rings.forEach((ring) => trace(areas.get(AREA_COLOURS.park), ring))
  const roads = new RoadGroups()
  const bridges = new RoadGroups()
  const lanes = new Path2D()
  const bridgeLanes = new Path2D()
  const tunnelMouths = new Path2D()
  for (const road of tile.roads) {
    if (road.level < 0) {
      if (road.tunnel && road.width >= LANE_MARKS_FROM_WIDTH) addMouths(tunnelMouths, road)
      continue
    }
    const above = road.level > 0
    ;(above ? bridges : roads).add(road)
    if (road.width >= LANE_MARKS_FROM_WIDTH && !road.link && roadColour(road) === COLOURS.asphalt)
      trace(above ? bridgeLanes : lanes, road.points, { close: false })
  }
  return {
    areas: areas.list(),
    water,
    roads: roads.list(),
    bridges: bridges.list(),
    lanes,
    bridgeLanes,
    tunnelMouths,
  }
}
