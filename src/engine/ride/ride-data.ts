/** Everything a motorcycle can stand on or bump into, made by the worker together with the meshes of a tile. */
import { LAYERS, ROAD_RANK } from '@/config/city.ts'
import { ARCADE } from '@/config/facade.ts'
import { PARK_FENCE } from '@/config/park-fence.ts'
import { PROMENADE } from '@/config/promenade.ts'
import { LAMP_POSTS } from '@/config/street-life.ts'
import { isDriven, onTileBorder, roadLayer, surfaceHeight } from '@/engine/city/build/ground.ts'
import { outlineOfGrave, type Grave } from '@/engine/city/build/graves.ts'
import {
  bridgeRailings,
  CUT_EDGE,
  DECK_EDGE,
  modelledBridges,
  openForRoads,
  RAILING,
  runs,
  underpassRailings,
  type ModelledBridges,
  type Railing,
} from '@/engine/city/build/railings.ts'
import { beside, ribbon, type RibbonStop } from '@/engine/city/build/ribbon.ts'
import { layOutLots, type Lot } from '@/engine/city/build/lots.ts'
import { layOutPromenades, type Promenade } from '@/engine/city/build/promenade.ts'
import { outlineOf, type Prop } from '@/engine/city/build/props/lay-out-props.ts'
import { DECK } from '@/engine/city/build/structures.ts'
import { distanceToLine } from '@/engine/world/geometry.ts'
import { cutsAcross } from '@/engine/world/medians.ts'
import type { Tree } from '@/engine/world/planting.ts'
import { at } from '@/shared/outline.ts'
import type { Coordinates, RoadPiece, Tile } from '@/shared/tile.ts'
import { buildGrid, type SegmentGrid } from './segment-grid.ts'

/**
 * One piece of road: x0, y0, x1, y1, height at both ends, half its width and what it is. Then the direction across
 * which it begins and ends (x and y each), because in a bend two pieces meet at a slanted line, exactly as drawn.
 */
export const ROAD_STRIDE = 12
/** One piece of wall: x0, y0, x1, y1, then foot and top at the first end, foot and top at the second. */
export const WALL_STRIDE = 8

/** What a piece of road is, as bits in one number. */
export const ROAD = {
  /** Asphalt or a paved street, not earth. */
  firm: 1,
  /** Has a raised pavement on both sides. */
  pavement: 2,
  /** The street above it goes on: a tunnel or an underpass with a ceiling. */
  covered: 4,
  /** Not flat: a ramp, a bridge or an underpass. */
  sloped: 8,
  /** Traffic goes only from the first end to the second. */
  oneway: 16,
  /** Good for starting a ride: a flat street for vehicles. */
  start: 32,
  /** Goes below the street and is open above, so there is no other ground here. */
  sunken: 64,
  /** Not a street: the raised floor of a covered walk behind columns. */
  walk: 128,
} as const

export interface RideData {
  readonly roads: SegmentGrid
  readonly walls: SegmentGrid
}

/** Water stops you at the bank. Lower than any bridge that crosses it. */
const BANK_TOP = 0.6
const BANK_PIECE = 3
/** From high up, a click may be this far away from the street it means. In metres. */
const FAR_REACH = 100
const FAR_CELL = 256
const DEEP = -10
const TRUNK = 0.16
/** Up to this height a street still has its pavement. The same as in the pipeline. */
const LOW = 0.12

/** What the picture and the ride share. Worked out once for both. */
interface Shared {
  readonly lots: readonly Lot[]
  readonly promenades: readonly Promenade[]
  readonly props: readonly Prop[]
  readonly graves: readonly Grave[]
  /** Famous bridges. Their railings are in the ride data of their models. */
  readonly models: ModelledBridges
}

/** Subways for people on foot are not drawn, so nobody may fall into one or touch its walls. */
const isDrawn = (road: RoadPiece): boolean =>
  isDriven(road) || (road.level >= 0 && !road.heights?.some((height) => height < 0))

export function buildRideData(
  whole: Tile,
  trees: readonly Tree[],
  piers: readonly number[][],
  { lots, promenades, props, graves, models }: Shared = {
    lots: layOutLots(whole),
    promenades: layOutPromenades(whole),
    props: [],
    graves: [],
    models: modelledBridges(whole.buildings),
  },
): RideData {
  const tile = { ...whole, roads: whole.roads.filter(isDrawn) }
  const around = [...tile.roads, ...whole.beyond]
  const walls: number[] = []
  const wall = (
    [ax, ay]: readonly [number, number],
    [bx, by]: readonly [number, number],
    [lowA, topA]: readonly [number, number],
    [lowB, topB]: readonly [number, number],
  ): void => {
    walls.push(ax, ay, bx, by, lowA, topA, lowB, topB)
  }
  for (const lot of lots) addLot(lot, wall)
  for (const prop of props) {
    const ring = outlineOf(prop)
    const span = [-0.5, prop.up + prop.height] as const
    for (let i = 0; i < ring.length; i += 2)
      wall([at(ring, i), at(ring, i + 1)], [at(ring, i + 2), at(ring, i + 3)], span, span)
  }
  for (const grave of graves) {
    const ring = outlineOfGrave(grave)
    const span = [-0.5, grave.high] as const
    for (let i = 0; i < ring.length; i += 2)
      wall([at(ring, i), at(ring, i + 1)], [at(ring, i + 2), at(ring, i + 3)], span, span)
  }
  for (const road of tile.roads) {
    for (const part of bridgeRailings(road, around, models))
      addRun(wall, part, (height) => [height - (road.level > 0 ? DECK : 0.5), height + RAILING])
    for (const part of underpassRailings(road, around)) addRun(wall, part, () => [0, RAILING])
    if (road.heights && road.level <= 0) addSides(road, around, wall)
  }
  addBanks(tile, around, wall)
  for (const { x, y } of trees) {
    wall([x - TRUNK, y], [x + TRUNK, y], [0, 6], [0, 6])
    wall([x, y - TRUNK], [x, y + TRUNK], [0, 6], [0, 6])
  }
  const { thick } = LAMP_POSTS
  for (const { x, y, height } of tile.lamps) {
    wall([x - thick, y], [x + thick, y], [0, height], [0, height])
    wall([x, y - thick], [x, y + thick], [0, height], [0, height])
  }
  for (const fence of tile.fences)
    for (let i = 0; i + 3 < fence.length; i += 2) {
      const [ax = 0, ay = 0, bx = 0, by = 0] = fence.slice(i, i + 4)
      const length = Math.hypot(bx - ax, by - ay) || 1
      const [ox, oy] = [ay - by, bx - ax].map((n) => (n / length) * PARK_FENCE.half) as [
        number,
        number,
      ]
      const span = [-0.5, PARK_FENCE.post.high] as const
      for (const way of [1, -1])
        wall([ax + ox * way, ay + oy * way], [bx + ox * way, by + oy * way], span, span)
    }
  for (const [ax = 0, ay = 0, bx = 0, by = 0, low = 0, top = 0] of piers)
    wall([ax, ay], [bx, by], [low, top], [low, top])

  const ground = [
    ...roadItems(tile),
    ...lots.flatMap(walkItems),
    ...promenades.flatMap(slabItems),
    ...tile.medians.flatMap(medianItems),
  ]
  // A raised floor only matters on itself. A street also matters beside itself, for its pavement and for a start.
  const reach = (item: number): number =>
    ground[item + 7] === ROAD.walk ? (ground[item + 6] ?? 0) + 1 : 20
  return {
    walls: buildGrid(walls, WALL_STRIDE, () => 1.2),
    roads: buildGrid(ground, ROAD_STRIDE, reach),
  }
}

/** Metres between two cuts through a middle strip. */
const CUT = 1

/** The raised floor of a middle strip, as narrow stripes from kerb to kerb. */
const medianItems = (rings: readonly Coordinates[]): number[] =>
  cutsAcross(rings, CUT).flatMap(({ ax, ay, bx, by }) => {
    const { pavement } = LAYERS
    return [ax, ay, bx, by, pavement, pavement, CUT * 0.52, ROAD.walk, 0, 0, 0, 0]
  })

/** House walls, columns, garden walls and gates. */
function addLot({ building, arcade, yard }: Lot, wall: AddWall): void {
  const around = (ring: Coordinates, span: Span): void => {
    for (let i = 0; i < ring.length; i += 2)
      wall([at(ring, i), at(ring, i + 1)], [at(ring, i + 2), at(ring, i + 3)], span, span)
  }
  const { height, rings, parts } = building
  if (parts) {
    // The way through an arch is open, and its top is far above the rider.
    for (const part of parts)
      for (const ring of part.rings) around(ring, [part.foot || -0.5, part.top])
    return
  }
  if (arcade) around(arcade.ground, [-0.5, ARCADE.height])
  for (const ring of rings) around(ring, [arcade ? ARCADE.height : -0.5, height])
  for (const [x, y] of arcade?.columns ?? []) {
    const r = ARCADE.radius
    around([x - r, y - r, x + r, y - r, x + r, y + r, x - r, y + r], [-0.5, ARCADE.height])
  }
  for (const { line, height: top } of yard?.parts ?? [])
    wall([line.ax, line.ay], [line.bx, line.by], [-0.5, top], [-0.5, top])
}

/** The floor of a covered walk, as a strip from the shops to the kerb. */
function walkItems({ arcade }: Lot): number[] {
  return (arcade?.walks ?? []).flatMap(({ outer, inner }) => {
    const [ax, ay] = [(outer.ax + inner.ax) / 2, (outer.ay + inner.ay) / 2]
    const [bx, by] = [(outer.bx + inner.bx) / 2, (outer.by + inner.by) / 2]
    const half = distanceToLine(ax, ay, [outer.ax, outer.ay, outer.bx, outer.by])
    const { pavement } = LAYERS
    return [ax, ay, bx, by, pavement, pavement, half, ROAD.walk, 0, 0, 0, 0]
  })
}

/** The slabs beside a promenade, as strips from the kerb to the shops. */
function slabItems({ half, pavements }: Promenade): number[] {
  const wide = PROMENADE.reach / 2
  return pavements.flatMap(({ side, stops }) => {
    // The picture needs many short pieces, but for riding a few long ones say the same.
    const few = stops.filter((_, i) => i % 4 === 0 || i === stops.length - 1)
    return few.slice(1).flatMap((to, i) => {
      const from = few[i]
      if (!from) return []
      const [a, b] = [from, to].map((stop) => beside(stop, side * (half + wide)))
      const { pavement } = LAYERS
      return [...(a ?? []), ...(b ?? []), pavement, pavement, wide, ROAD.walk, 0, 0, 0, 0]
    })
  })
}

type AddWall = (
  a: readonly [number, number],
  b: readonly [number, number],
  heightsA: readonly [number, number],
  heightsB: readonly [number, number],
) => void

type Span = readonly [foot: number, top: number]

function addRun(wall: AddWall, { side, stops }: Railing, span: (height: number) => Span): void {
  stops.slice(1).forEach((b, i) => {
    const a = stops[i]
    if (a) wall(beside(a, side), beside(b, side), span(a.height), span(b.height))
  })
}

/** The walls inside an underpass or a tunnel, and the sides of a ramp that is higher than a step. */
function addSides(road: RoadPiece, roads: readonly RoadPiece[], wall: AddWall): void {
  const inside = (height: number): Span => [
    height - 1,
    road.tunnel ? Math.min(-0.1, height + 4.5) : 0.05,
  ]
  const ramp = (height: number): Span => [-0.5, height + 0.05]
  const stops = ribbon(road.points, road.heights)
  for (const [wanted, edge, span] of [
    [(h: number) => h < -0.3, CUT_EDGE, inside],
    [(h: number) => h > 0.3, DECK_EDGE, ramp],
  ] as const)
    for (const side of [road.width / 2 + edge, -road.width / 2 - edge])
      for (const part of openForRoads(road, stops, side, roads))
        for (const run of runs(part.stops, (stop) => wanted(stop.height)))
          addRun(wall, { side, stops: run }, span)
}

/** The edge of the river, canals and ponds, open where a street crosses them. */
function addBanks(tile: Tile, around: readonly RoadPiece[], wall: AddWall): void {
  const crossing = around.filter((r) => r.level >= 0)
  const crossed = (x: number, y: number): boolean =>
    crossing.some((road) => {
      const height = surfaceHeight(road, x, y, -DECK_EDGE)
      return height !== null && height < BANK_TOP + 0.4
    })
  for (const { kind, rings } of tile.areas) {
    if (kind !== 'water') continue
    for (const ring of rings)
      for (let i = 0; i < ring.length; i += 2) {
        const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
        if ((ax === bx && onTileBorder(ax)) || (ay === by && onTileBorder(ay))) continue
        const count = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / BANK_PIECE))
        for (let k = 0; k < count; k++) {
          const point = (t: number): [number, number] => [ax + (bx - ax) * t, ay + (by - ay) * t]
          if (crossed(...point((k + 0.5) / count))) continue
          const span = [DEEP, BANK_TOP] as const
          wall(point(k / count), point((k + 1) / count), span, span)
        }
      }
  }
}

/** The direction of travel at a stop, straight across the line where two pieces meet. */
function forward({ leftX, leftY }: RibbonStop): [number, number] {
  const length = Math.hypot(leftX, leftY) || 1
  return [leftY / length, -leftX / length]
}

/** The main streets of the whole city, so that somebody high above it can point at one. */
export const buildFarStreets = (overview: Tile): SegmentGrid =>
  buildGrid(roadItems(overview), ROAD_STRIDE, () => FAR_REACH, FAR_CELL)

function roadItems({ roads }: Tile): number[] {
  const items: number[] = []
  for (const road of roads) {
    const rank = ROAD_RANK[road.kind]
    const flat = road.heights === null
    if (flat && road.level !== 0) continue
    const code =
      (road.kind === 'path' || road.kind === 'track' ? 0 : ROAD.firm) |
      (road.tunnel ? ROAD.covered : 0) |
      (flat ? 0 : ROAD.sloped) |
      (road.oneway ? ROAD.oneway : 0) |
      (flat && rank >= ROAD_RANK.street && !road.link && !road.restricted ? ROAD.start : 0)
    // Wheels must stand on the surface that you see, which lies a few centimetres higher.
    const lift = roadLayer(road)
    // On a bridge the deck is a little wider than the road, and so is the floor of an underpass.
    const half = road.width / 2 + (flat ? 0 : road.level > 0 ? DECK_EDGE : CUT_EDGE)
    const stops = ribbon(road.points, road.heights)
    for (let i = 0; i + 1 < stops.length; i++) {
      const [a, b] = [stops[i], stops[i + 1]]
      if (!a || !b) continue
      const [lowest, highest] = [Math.min(a.height, b.height), Math.max(a.height, b.height)]
      const sunken = lowest < -0.03 && !road.tunnel ? ROAD.sunken : 0
      const level = road.level === 0 && lowest > -LOW && highest < LOW
      // A promenade brings its own slabs, which are wider.
      const beside = level && rank >= ROAD_RANK.street && road.kind !== 'promenade'
      const pavement = beside ? ROAD.pavement : 0
      items.push(a.x, a.y, b.x, b.y, a.height + lift, b.height + lift, half)
      items.push(code | sunken | pavement, ...forward(a), ...forward(b))
    }
  }
  return items
}
