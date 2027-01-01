import { AREA_COLOURS_3D, GROUND_COLOURS, LAYERS, ROAD_RANK } from '@/config/city.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import { at, inset, lengthAround, orient, turn } from '@/shared/outline.ts'
import {
  TILE_SIZE,
  type AreaKind,
  type AreaPiece,
  type Coordinates,
  type RoadPiece,
  type Tile,
} from '@/shared/tile.ts'
import type { Lot } from './lots.ts'
import {
  rgb,
  type Corner,
  type Detail,
  type MeshWriter,
  type Rgb,
  type Surface,
} from './mesh-writer.ts'
import { triangulate } from './polygon.ts'
import { beside, divided, ribbon, type RibbonStop } from './ribbon.ts'

const UP: Corner = [0, 0, 1]
const NOTHING: Detail = [0, 0, 0, 0]
const AREA_SURFACES: Readonly<Record<AreaKind, Surface>> = {
  water: 'pond',
  park: 'grass',
  grove: 'grove',
  farmland: 'field',
  plaza: 'plaza',
  sport: 'sport',
  cemetery: 'dirt',
}
/** Later kinds lie on top and are drawn later: a path of paving through a park stays visible. */
const AREA_ORDER: readonly AreaKind[] = [
  'farmland',
  'cemetery',
  'grove',
  'park',
  'sport',
  'plaza',
  'water',
]
/** Corners of the round end of a road. */
const END_CORNERS = 6

export const isDriven = ({ kind }: RoadPiece): boolean => kind !== 'path' && kind !== 'pedestrian'

export const onTileBorder = (value: number): boolean =>
  Math.abs(value / TILE_SIZE - Math.round(value / TILE_SIZE)) * TILE_SIZE < 0.1

function surfaceOf({ kind }: RoadPiece): readonly [Surface, Rgb] {
  if (ROAD_RANK[kind] >= ROAD_RANK.tertiary) return ['asphalt', rgb(GROUND_COLOURS.asphalt)]
  if (kind === 'path' || kind === 'track') return ['dirt', rgb(GROUND_COLOURS.dirt)]
  if (kind === 'promenade') return ['setts', rgb(GROUND_COLOURS.setts)]
  if (kind === 'pedestrian') return ['plaza', rgb(GROUND_COLOURS.paving)]
  return ['street', rgb(GROUND_COLOURS.street)]
}

/** Roads of the same class get slightly different heights, so they never flicker where they cross. */
export function roadLayer({ kind, points }: RoadPiece): number {
  const chance = seededRandom(seedFromPosition(points[0] ?? 0, points[1] ?? 0))()
  return LAYERS.roads + (ROAD_RANK[kind] + chance * 0.9) * LAYERS.roadStep
}

/** Width of the stones along the edge of a pavement, in metres. */
const KERB = 0.17

/** A middle strip narrower than this is paved, because nothing would grow there. In metres. */
const GREEN_FROM = 1.6

/** An area of a long strip is its length times its width, and its outline is twice its length. */
const widthOf = (outline: Coordinates): number => Math.abs(turn(outline)) / lengthAround(outline)

/** The strips between both directions of a street, with grass inside the kerb. */
export function addMedians(
  mesh: MeshWriter,
  medians: Tile['medians'],
  around: readonly RoadPiece[],
): void {
  const isGreen = ([outline = []]: readonly Coordinates[]): boolean =>
    widthOf(outline) >= GREEN_FROM
  addPavements(mesh, medians.filter(isGreen), around, 'grass')
  addPavements(
    mesh,
    medians.filter((shape) => !isGreen(shape)),
    around,
  )
}

/** Main streets have painted kerbs. Small two-way ones in the neighbourhoods and motorways don't. */
const isPainted = ({ kind, oneway, level, link }: RoadPiece): boolean =>
  level === 0 &&
  (['primary', 'secondary', 'trunk'].includes(kind) || (kind === 'tertiary' && oneway && !link))

/** Metres between a kerb and the edge of the street that it belongs to. */
const KERB_REACH = 0.7

/** Raised pavements with a stone edge. Their shapes are already open at junctions: see pavements.ts in the pipeline. */
export function addPavements(
  mesh: MeshWriter,
  pavements: Tile['pavements'],
  around: readonly RoadPiece[],
  surface: 'pavement' | 'grass' = 'pavement',
): void {
  const paint = rgb(surface === 'grass' ? AREA_COLOURS_3D.park : GROUND_COLOURS.pavement)
  const stone = rgb(GROUND_COLOURS.kerb)
  const top = LAYERS.pavement
  const painted = around.filter(isPainted)
  for (const shape of pavements) {
    const rings = orient(shape)
    const { points, index } = triangulate(rings)
    const corners: number[] = []
    for (let i = 0; i < points.length; i += 2)
      corners.push(
        mesh.corner([points[i] ?? 0, points[i + 1] ?? 0, top], UP, paint, surface, NOTHING),
      )
    for (let i = 0; i < index.length; i += 3)
      mesh.triangle(
        corners[index[i] as number] as number,
        corners[index[i + 1] as number] as number,
        corners[index[i + 2] as number] as number,
      )
    for (const ring of rings) addKerb(mesh, ring, stone, painted)
  }
}

/** The floor of a covered walk. It lies on top of the pavement, so there is one even surface up to the kerb. */
export function addWalks(mesh: MeshWriter, lots: readonly Lot[]): void {
  const paint = rgb(GROUND_COLOURS.pavement)
  const flat = [NOTHING, NOTHING, NOTHING, NOTHING] as const
  const top = LAYERS.pavement + 0.01
  for (const { arcade } of lots)
    for (const { outer, inner } of arcade?.walks ?? []) {
      const edge: readonly [Corner, Corner] = [
        [outer.ax, outer.ay, top],
        [outer.bx, outer.by, top],
      ]
      mesh.quad(
        [...edge, [inner.bx, inner.by, top], [inner.ax, inner.ay, top]],
        UP,
        paint,
        'pavement',
        flat,
      )
      mesh.quad(
        [[outer.ax, outer.ay, 0], [outer.bx, outer.by, 0], edge[1], edge[0]],
        outer.out,
        rgb(GROUND_COLOURS.kerb),
        'kerb',
        flat,
      )
    }
}

/** The first number of a kerb's details says whether its stones are painted. */
function addKerb(
  mesh: MeshWriter,
  ring: Coordinates,
  stone: Rgb,
  painted: readonly RoadPiece[],
): void {
  const inner = inset(ring, KERB)
  // A touch above the slabs, so the two don't flicker.
  const top = LAYERS.pavement + 0.006
  let along = 0
  for (let i = 0; i < ring.length; i += 2) {
    const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
    const length = Math.hypot(bx - ax, by - ay)
    const cut = (onTileBorder(ax) && ax === bx) || (onTileBorder(ay) && ay === by)
    // The pavement goes on in the next tile.
    if (cut || length < 0.05) continue
    const out: Corner = [(by - ay) / length, (ax - bx) / length, 0]
    const [x, y] = [(ax + bx) / 2, (ay + by) / 2]
    const paint = painted.some((road) => surfaceHeight(road, x, y, -KERB_REACH) !== null) ? 1 : 0
    const [start, end]: [Detail, Detail] = [
      [paint, along, 0, 0],
      [paint, along + length, 0, 0],
    ]
    mesh.quad(
      [
        [ax, ay, 0],
        [bx, by, 0],
        [bx, by, top],
        [ax, ay, top],
      ],
      out,
      stone,
      'kerb',
      [start, end, end, start],
    )
    mesh.quad(
      [
        [ax, ay, top],
        [bx, by, top],
        [at(inner, i + 2), at(inner, i + 3), top],
        [at(inner, i), at(inner, i + 1), top],
      ],
      UP,
      stone,
      'kerb',
      [start, end, end, start],
    )
    along += length
  }
}

type Box = readonly [west: number, south: number, east: number, north: number]
const boxes = new WeakMap<RoadPiece, Box>()

/** The rectangle around the middle line of a road. It is asked for thousands of times, so it is kept. */
function boxOf(road: RoadPiece): Box {
  let box = boxes.get(road)
  if (!box) {
    const { points } = road
    let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity]
    for (let i = 0; i < points.length; i += 2) {
      const [x, y] = [points[i] ?? 0, points[i + 1] ?? 0]
      west = Math.min(west, x)
      east = Math.max(east, x)
      south = Math.min(south, y)
      north = Math.max(north, y)
    }
    box = [west, south, east, north]
    boxes.set(road, box)
  }
  return box
}

/** Height of a road surface at a point on it, or null when the point lies beside the road. */
export function surfaceHeight(
  road: RoadPiece,
  x: number,
  y: number,
  margin: number,
): number | null {
  const { points, heights, width } = road
  let best = width / 2 - margin
  const [west, south, east, north] = boxOf(road)
  if (x < west - best || x > east + best || y < south - best || y > north + best) return null
  let height: number | null = null
  for (let i = 0; i + 3 < points.length; i += 2) {
    const ax = points[i] ?? 0
    const ay = points[i + 1] ?? 0
    const dx = (points[i + 2] ?? 0) - ax
    const dy = (points[i + 3] ?? 0) - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    const away = Math.hypot(ax + dx * t - x, ay + dy * t - y)
    if (away >= best) continue
    best = away
    const from = heights?.[i / 2] ?? 0
    height = from + ((heights?.[i / 2 + 1] ?? 0) - from) * t
  }
  return height
}

/** Metres between two places where the edge of a road is checked for a junction. */
const EDGE_PIECE = 3
/** How far another road must cover an edge before its line disappears. */
const COVERED = 0.5

/** A stop that knows on which sides another road lies on top of the edge: 1 is covered and 0 is free. */
interface MarkedStop extends RibbonStop {
  readonly left: number
  readonly right: number
}

/** Finds the parts of a road where its edge lines would run across another street. */
export function markJunctions(
  road: RoadPiece,
  stops: readonly RibbonStop[],
  roads: readonly RoadPiece[],
): MarkedStop[] {
  const half = road.width / 2
  const near = roads.filter((other) => other !== road && isDriven(other))
  const covered = (stop: RibbonStop, side: number): number => {
    const [x, y] = beside(stop, side * (half - 0.3))
    return near.some((other) => {
      const height = surfaceHeight(other, x, y, COVERED)
      return height !== null && Math.abs(height - stop.height) < 0.6
    })
      ? 1
      : 0
  }
  const own = new Set(stops.map((stop) => stop.along))
  const marked = divided(stops, EDGE_PIECE).map((stop) => ({
    ...stop,
    left: covered(stop, 1),
    right: covered(stop, -1),
  }))
  // Between two junctions one long piece is enough.
  return marked.filter((stop, i) => {
    const [before, after] = [marked[i - 1], marked[i + 1]]
    if (!before || !after || own.has(stop.along)) return true
    return [before, after].some((s) => s.left !== stop.left || s.right !== stop.right)
  })
}

/** Draws one strip. `details.width` of 0 means a surface without lane marks. */
export function addStrip(
  mesh: MeshWriter,
  stops: readonly (RibbonStop & Partial<MarkedStop>)[],
  { half, lift, width }: { half: number; lift: number; width: number },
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
        (side > 0 ? stop.left : stop.right) ?? 0,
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
 * `around` also holds the roads beyond the border, and is null for the far ground, which has no lane marks.
 * Big roads and bridges come last, because in the far ground whatever is drawn later lies on top.
 */
export function addRoads(
  mesh: MeshWriter,
  roads: readonly RoadPiece[],
  around: readonly RoadPiece[] | null,
): void {
  const upwards = roads.toSorted(
    (a, b) => a.level - b.level || ROAD_RANK[a.kind] - ROAD_RANK[b.kind],
  )
  for (const road of upwards) {
    if (road.level < 0) continue
    const [surface, colour] = surfaceOf(road)
    const half = road.width / 2
    const lift = around ? roadLayer(road) : LAYERS.far
    for (const stops of aboveGround(ribbon(road.points, road.heights))) {
      const [first, last] = [stops[0], stops.at(-1)]
      if (!first || !last) continue
      // From far away, lane marks would only flicker.
      // Lane marks, or stones that lie in line with the street.
      const paved = surface === 'asphalt' || surface === 'setts' || surface === 'plaza'
      const marks = around && paved && !road.link ? road.width : 0
      const strip = around && marks > 0 ? markJunctions(road, stops, around) : stops
      addStrip(mesh, strip, { half, lift, width: marks }, colour, surface)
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
