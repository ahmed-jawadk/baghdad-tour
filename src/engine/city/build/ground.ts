import {
  AREA_COLOURS_3D,
  GROUND_COLOURS,
  LAYERS,
  PAVEMENT_WIDTH,
  ROAD_RANK,
} from '@/config/city.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import { TILE_SIZE, type AreaKind, type AreaPiece, type RoadPiece } from '@/shared/tile.ts'
import { rgb, type Corner, type MeshWriter, type Rgb, type Surface } from './mesh-writer.ts'
import { triangulate } from './polygon.ts'
import { beside, ribbon, type RibbonStop } from './ribbon.ts'

const UP: Corner = [0, 0, 1]
const AREA_SURFACES: Readonly<Record<AreaKind, Surface>> = {
  water: 'pond',
  park: 'grass',
  grove: 'grove',
  farmland: 'field',
  plaza: 'plaza',
  sport: 'sport',
}
/** Later kinds lie on top and are drawn later: a path of paving through a park stays visible. */
const AREA_ORDER: readonly AreaKind[] = ['farmland', 'grove', 'park', 'sport', 'plaza', 'water']
/** Corners of the round end of a road. */
const END_CORNERS = 6

export const isDriven = ({ kind }: RoadPiece): boolean => kind !== 'path' && kind !== 'pedestrian'

export const onTileBorder = (value: number): boolean =>
  Math.abs(value / TILE_SIZE - Math.round(value / TILE_SIZE)) * TILE_SIZE < 0.1

function surfaceOf({ kind }: RoadPiece): readonly [Surface, Rgb] {
  if (ROAD_RANK[kind] >= ROAD_RANK.tertiary) return ['asphalt', rgb(GROUND_COLOURS.asphalt)]
  if (kind === 'path' || kind === 'track') return ['dirt', rgb(GROUND_COLOURS.dirt)]
  if (kind === 'pedestrian') return ['plaza', rgb(GROUND_COLOURS.paving)]
  return ['street', rgb(GROUND_COLOURS.street)]
}

/** Roads of the same class get slightly different heights, so they never flicker where they cross. */
function roadLayer({ kind, points }: RoadPiece): number {
  const chance = seededRandom(seedFromPosition(points[0] ?? 0, points[1] ?? 0))()
  return LAYERS.roads + (ROAD_RANK[kind] + chance * 0.9) * LAYERS.roadStep
}

/** Draws one strip. `details.width` of 0 means a surface without lane marks. */
export function addStrip(
  mesh: MeshWriter,
  stops: readonly RibbonStop[],
  { half, lift, width, seed }: { half: number; lift: number; width: number; seed: number },
  colour: Rgb,
  surface: Surface,
): void {
  let last: [number, number] | null = null
  for (const stop of stops) {
    const pair = [half, -half].map((side) =>
      mesh.corner([...beside(stop, side), stop.height + lift], UP, colour, surface, [
        side,
        stop.along,
        width,
        seed,
      ]),
    ) as [number, number]
    if (last) {
      mesh.triangle(last[0], last[1], pair[1])
      mesh.triangle(last[0], pair[1], pair[0])
    }
    last = pair
  }
}

/** A half circle at the end of a road, so that crossings have no notches. */
function addRoundEnd(
  mesh: MeshWriter,
  stop: RibbonStop,
  forward: 1 | -1,
  half: number,
  lift: number,
  colour: Rgb,
  surface: Surface,
): void {
  if (onTileBorder(stop.x) || onTileBorder(stop.y)) return
  const up = stop.height + lift
  const middle = mesh.corner([stop.x, stop.y, up], UP, colour, surface, [0, 0, 0, 0])
  const start = Math.atan2(stop.leftY, stop.leftX)
  let last = -1
  for (let i = 0; i <= END_CORNERS; i++) {
    const angle = start - (forward * Math.PI * i) / END_CORNERS
    const corner = mesh.corner(
      [stop.x + Math.cos(angle) * half, stop.y + Math.sin(angle) * half, up],
      UP,
      colour,
      surface,
      [half, 0, 0, 0],
    )
    if (last >= 0) {
      if (forward === 1) mesh.triangle(middle, corner, last)
      else mesh.triangle(middle, last, corner)
    }
    last = corner
  }
}

export function addAreas(mesh: MeshWriter, areas: readonly AreaPiece[], lift: number): void {
  const layer = ({ kind }: AreaPiece): number => AREA_ORDER.indexOf(kind)
  for (const { kind, rings } of areas.toSorted((a, b) => layer(a) - layer(b))) {
    const { points, index } = triangulate(rings)
    const colour = rgb(AREA_COLOURS_3D[kind])
    const up = lift + AREA_ORDER.indexOf(kind) * 0.003
    const corners: number[] = []
    for (let i = 0; i < points.length; i += 2)
      corners.push(
        mesh.corner(
          [points[i] ?? 0, points[i + 1] ?? 0, up],
          UP,
          colour,
          AREA_SURFACES[kind],
          [0, 0, 0, 0],
        ),
      )
    for (let i = 0; i < index.length; i += 3)
      mesh.triangle(
        corners[index[i] as number] as number,
        corners[index[i + 1] as number] as number,
        corners[index[i + 2] as number] as number,
      )
  }
}

/**
 * Roads on the ground, on ramps and on bridges. Sunken parts are left out: see structures.ts.
 * Big roads and bridges come last, because in the far ground whatever is drawn later lies on top.
 */
export function addRoads(mesh: MeshWriter, roads: readonly RoadPiece[], pavements: boolean): void {
  const upwards = roads.toSorted(
    (a, b) => a.level - b.level || ROAD_RANK[a.kind] - ROAD_RANK[b.kind],
  )
  for (const road of upwards) {
    if (road.level < 0) continue
    const [surface, colour] = surfaceOf(road)
    const seed = seededRandom(seedFromPosition(road.points[0] ?? 0, road.points[1] ?? 0))()
    const half = road.width / 2
    const lift = pavements ? roadLayer(road) : LAYERS.far
    for (const stops of aboveGround(ribbon(road.points, road.heights))) {
      const [first, last] = [stops[0], stops.at(-1)]
      if (!first || !last) continue
      const flat = road.heights === null
      if (pavements && flat && ROAD_RANK[road.kind] >= ROAD_RANK.street) {
        const wide = half + PAVEMENT_WIDTH
        const paint = rgb(GROUND_COLOURS.pavement)
        const strip = { half: wide, lift: LAYERS.pavement, width: road.width, seed }
        addStrip(mesh, stops, strip, paint, 'pavement')
        addRoundEnd(mesh, first, -1, wide, LAYERS.pavement, paint, 'pavement')
        addRoundEnd(mesh, last, 1, wide, LAYERS.pavement, paint, 'pavement')
      }
      // From far away, lane marks would only flicker.
      const marks = pavements && surface === 'asphalt' && !road.link ? road.width : 0
      addStrip(mesh, stops, { half, lift, width: marks, seed }, colour, surface)
      if (road.level > 0) continue
      addRoundEnd(mesh, first, -1, half, lift, colour, surface)
      addRoundEnd(mesh, last, 1, half, lift, colour, surface)
    }
  }
}

/** Below this, a road is drawn as part of an underpass. */
export const SUNKEN_FROM = -0.12

/** Cuts a road into the parts that are not sunken. */
function aboveGround(stops: readonly RibbonStop[]): RibbonStop[][] {
  return cutAt(stops, (height) => height >= SUNKEN_FROM)
}

/** Cuts a road where its height passes SUNKEN_FROM, and keeps the wanted parts. */
export function cutAt(
  stops: readonly RibbonStop[],
  wanted: (height: number) => boolean,
): RibbonStop[][] {
  if (stops.every((s) => wanted(s.height))) return [[...stops]]
  const parts: RibbonStop[][] = []
  let current: RibbonStop[] = []
  stops.forEach((stop, i) => {
    const before = stops[i - 1]
    if (before && wanted(before.height) !== wanted(stop.height)) {
      const t = (SUNKEN_FROM - before.height) / (stop.height - before.height)
      const between = (a: number, b: number): number => a + (b - a) * t
      const edge: RibbonStop = {
        x: between(before.x, stop.x),
        y: between(before.y, stop.y),
        height: SUNKEN_FROM,
        along: between(before.along, stop.along),
        leftX: between(before.leftX, stop.leftX),
        leftY: between(before.leftY, stop.leftY),
      }
      current.push(edge)
      if (wanted(before.height)) {
        parts.push(current)
        current = []
      } else current = [edge]
    }
    if (wanted(stop.height)) current.push(stop)
  })
  if (current.length > 1) parts.push(current)
  return parts.filter((part) => part.length > 1)
}
