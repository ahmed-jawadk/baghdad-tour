/**
 * What stands on every plot: a house, an arcade on columns, or a garden wall with a gate.
 *
 * The picture and the motorcycle both read this. If each of them worked it out alone, the rider would sooner or later
 * hit a wall that nobody can see.
 */
import { ARCADE, YARD } from '@/config/facade.ts'
import { distanceToLine } from '@/engine/world/geometry.ts'
import type { Tree } from '@/engine/world/planting.ts'
import { lengthAround, moveEdges, orient, turn } from '@/shared/outline.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import type { Building, Coordinates, RoadPiece, Tile } from '@/shared/tile.ts'
import { Neighbours, Streets, wallBetween, wallsOf, type Wall } from './neighbours.ts'

/** The paved floor in front of the shops: behind the columns, and on to the street in front of them. */
export interface Walk {
  readonly outer: Wall
  readonly inner: Wall
}

export interface ArcadeFront {
  /** The wall above the columns, and the wall with the shops behind them. */
  readonly outer: Wall
  readonly inner: Wall
  /** Metres from the outer wall back to the middle of the columns. */
  readonly edge: number
}

/** A covered walk: the ground floor stands back and columns carry the floors above. */
export interface Arcade {
  /** The outline of the ground floor. */
  readonly ground: Coordinates
  /** For each front: where the columns stand, and where the shops behind them are. */
  readonly fronts: readonly ArcadeFront[]
  readonly walks: readonly Walk[]
  readonly columns: readonly (readonly [x: number, y: number])[]
}

export type YardPartKind = 'wall' | 'gate' | 'door' | 'post'
/** One piece of a garden wall, as a line with a thickness. */
export interface YardPart {
  readonly kind: YardPartKind
  readonly line: Wall
  readonly height: number
}
export interface Yard {
  readonly parts: readonly YardPart[]
  readonly ground: Coordinates
  readonly garden: boolean
  readonly tree: Tree | null
}

export interface Lot {
  readonly building: Building
  readonly arcade: Arcade | null
  readonly yard: Yard | null
}

/** Metres between a front and the edge of its street. */
const REACH = { arcade: 9, yard: 8 } as const
/** A step in a front that is shorter than this belongs to the front beside it. */
const SHORT = 1.6
/** Width of the stones along the edge of a pavement, which stay visible. */
const KERB = 0.2

const fraction = (from: number, to: number, share: number): number => from + (to - from) * share

export function layOutLots({ buildings, roads, beyond }: Tile): Lot[] {
  const ground = [...roads, ...beyond].filter((r) => r.level === 0 && !r.heights)
  const shopping = new Streets(ground.filter((r) => r.shops !== 'none'))
  const driven = new Streets(ground.filter((r) => r.kind !== 'path'))
  const neighbours = new Neighbours(buildings)
  return buildings.map((building): Lot => {
    if (building.parts) return { building, arcade: null, yard: null }
    const arcade = building.style === 'arcade' ? buildArcade(building, shopping, neighbours) : null
    const lot = building.style === 'villa' ? buildYard(building, driven, neighbours) : null
    return lot ?? { building, arcade, yard: null }
  })
}

const cornerOf = ({ ax, ay }: Wall): string => `${ax.toFixed(2)} ${ay.toFixed(2)}`

/** The walls of the ground floor behind the columns, and whether each one has shops. */
export function wallsBehindColumns({ ground, fronts }: Arcade): { wall: Wall; shops: boolean }[] {
  const inner = new Set(fronts.map((front) => cornerOf(front.inner)))
  return [...wallsOf(ground)].map((wall) => ({
    wall,
    shops: wall.length > 2 && inner.has(cornerOf(wall)),
  }))
}
/** The front that a wall of the upper floors belongs to, or null when no columns stand below it. */
export const frontAbove = ({ fronts }: Arcade, wall: Wall): ArcadeFront | null =>
  fronts.find((front) => cornerOf(front.outer) === cornerOf(wall)) ?? null

const edgesOf = (ring: Coordinates): Wall[] =>
  Array.from({ length: ring.length / 2 }, (_, i) => {
    const next = ((i + 1) * 2) % ring.length
    return wallBetween(ring[i * 2] ?? 0, ring[i * 2 + 1] ?? 0, ring[next] ?? 0, ring[next + 1] ?? 0)
  })

function buildArcade(building: Building, streets: Streets, neighbours: Neighbours): Arcade | null {
  const [outline] = orient(building.rings)
  if (!outline || building.rings.length > 1) return null
  if (building.height < ARCADE.height + 3) return null
  const edges = edgesOf(outline)
  const isFront = edges.map(
    (edge) =>
      edge.length > SHORT &&
      streets.facing(edge, REACH.arcade) !== null &&
      !neighbours.touches(edge, building, 1.6),
  )
  const count = edges.length
  const joined = isFront.map(
    (front, i) =>
      front ||
      ((edges[i]?.length ?? 0) <= SHORT &&
        isFront[(i + 1) % count] === true &&
        isFront[(i + count - 1) % count] === true),
  )
  if (!joined.includes(true)) return null
  const moved = moveEdges(
    outline,
    joined.map((front) => (front ? ARCADE.depth : 0)),
  )
  if (!moved || turn(moved.ring) < turn(outline) * 0.4) return null
  const fronts = edges.flatMap((outer, i) => {
    const inner = moved.edges[i]
    return joined[i] && inner
      ? [{ outer, inner: wallBetween(...inner), edge: columnEdge(outer, streets) }]
      : []
  })
  const columns = fronts.flatMap(({ outer, edge }) => {
    if (outer.length < SHORT) return []
    const spaces = Math.max(1, Math.round(outer.length / ARCADE.spacing))
    return Array.from({ length: spaces }, (_, i): [number, number] => {
      const along = (i + 0.5) / spaces
      return [
        fraction(outer.ax, outer.bx, along) - outer.out[0] * edge,
        fraction(outer.ay, outer.by, along) - outer.out[1] * edge,
      ]
    })
  })
  // On a promenade the slabs already reach from the kerb to the shops.
  const walks = fronts
    .filter(({ outer }) => streets.facing(outer, REACH.arcade)?.road.kind !== 'promenade')
    .map(({ outer, inner }) => ({ inner, outer: towardsStreet(outer, streets) }))
  return { ground: moved.ring, fronts, walks, columns }
}

/** How far a front is from the edge of its street at its closest place. */
function gapTo({ points, width }: RoadPiece, { ax, ay, bx, by }: Wall): number {
  const places = [0, 0.25, 0.5, 0.75, 1].map((share) =>
    distanceToLine(fraction(ax, bx, share), fraction(ay, by, share), points),
  )
  return Math.min(...places) - width / 2
}

/** Where a house stands very close to a promenade, its columns move back and the upper floors reach out above them. */
function columnEdge(front: Wall, streets: Streets): number {
  const road = streets.facing(front, REACH.arcade)?.road
  if (road?.kind !== 'promenade') return ARCADE.edge
  const missing = ARCADE.fromKerb - (gapTo(road, front) + ARCADE.edge)
  return ARCADE.edge + Math.max(0, Math.min(ARCADE.depth / 3, missing))
}

/** Moves the front line forward to the kerb. On the map there is often a strip of bare ground beside the pavement. */
function towardsStreet(front: Wall, streets: Streets): Wall {
  const { ax, ay, bx, by, out } = front
  const road = streets.facing(front, REACH.arcade)?.road
  if (!road) return front
  // The narrowest place decides, so that the floor never lies on the street in a bend.
  const far = Math.max(0, gapTo(road, front) - KERB)
  return wallBetween(ax + out[0] * far, ay + out[1] * far, bx + out[0] * far, by + out[1] * far)
}

/** Only our own plots reach up to the street. Hand-drawn and detected outlines are the house itself. */
function buildYard(building: Building, streets: Streets, neighbours: Neighbours): Lot | null {
  const [outline] = orient(building.rings)
  if (!outline || building.source !== 'plot' || building.rings.length > 1) return null
  const random = seededRandom(seedFromPosition(outline[2] ?? 0, outline[3] ?? 0))
  const edges = edgesOf(outline)
  const fronts = edges
    .flatMap((edge, i) => {
      const facing = edge.length > 6.5 ? streets.facing(edge, REACH.yard) : null
      return facing && !neighbours.touches(edge, building, 1) ? [{ edge, i, gap: facing.gap }] : []
    })
    .sort((a, b) => a.gap - b.gap)
  // A corner plot can open to either street.
  const near = fronts.filter(({ gap }) => gap < (fronts[0]?.gap ?? 0) + 0.8)
  const front = near[Math.floor(random() * near.length)]
  if (!front) return null

  const area = turn(outline) / 2
  const plotDepth = area / front.edge.length
  const wanted = fraction(YARD.shallowest, YARD.deepest, random())
  const depth = Math.min(wanted, plotDepth - YARD.house.depth)
  if (depth < YARD.shallowest || area - depth * front.edge.length < YARD.house.area) return null
  const moved = moveEdges(
    outline,
    edges.map((_, i) => (i === front.i ? depth : 0)),
  )
  const inner = moved?.edges[front.i]
  if (!moved || !inner || turn(moved.ring) / lengthAround(moved.ring) < 5) return null

  const { ax, ay, bx, by } = front.edge
  const [hx0, hy0, hx1, hy1] = inner
  const height = fraction(YARD.wall.lowest, YARD.wall.highest, random())
  const parts = [
    ...frontParts(front.edge, height, random() < 0.5),
    sideWall(hx0, hy0, ax, ay, height),
    sideWall(bx, by, hx1, hy1, height),
  ]
  const ground = [ax, ay, bx, by, hx1, hy1, hx0, hy0]
  return {
    building: { ...building, rings: [moved.ring] },
    arcade: null,
    yard: { parts, ground, garden: random() < YARD.garden, tree: plant(front.edge, depth, random) },
  }
}

/** A line moved to the inside of the plot, so walls of two neighbours stand back to back. */
function sideWall(ax: number, ay: number, bx: number, by: number, height: number): YardPart {
  const { out } = wallBetween(ax, ay, bx, by)
  const [dx, dy] = [(-out[0] * YARD.wall.thickness) / 2, (-out[1] * YARD.wall.thickness) / 2]
  return { kind: 'wall', height, line: wallBetween(ax + dx, ay + dy, bx + dx, by + dy) }
}

/** From one end: post, gate for the car, post, small door, post, and a wall for the rest. */
function frontParts(edge: Wall, height: number, fromStart: boolean): YardPart[] {
  const { length, out } = edge
  const { gate, post } = YARD
  const inside = YARD.wall.thickness / 2
  const at = (along: number): [number, number] => {
    const share = (fromStart ? along : length - along) / length
    return [
      fraction(edge.ax, edge.bx, share) - out[0] * inside,
      fraction(edge.ay, edge.by, share) - out[1] * inside,
    ]
  }
  const parts: YardPart[] = []
  let along = 0
  const add = (kind: YardPartKind, wide: number, high: number): void => {
    const [from, to] = [at(along), at(along + wide)]
    const line = fromStart ? wallBetween(...from, ...to) : wallBetween(...to, ...from)
    parts.push({ kind, line, height: high })
    along += wide
  }
  const postHeight = Math.max(height, gate.height) + 0.18
  add('post', post, postHeight)
  add('gate', Math.min(gate.width, length * 0.48), gate.height)
  add('post', post, postHeight)
  if (length - along > gate.door + post + 0.8) {
    add('door', gate.door, gate.height)
    add('post', post, postHeight)
  }
  if (length - along > 0.3) add('wall', length - along, height)
  return parts
}

/** One tree stands at the end without the gate, close to the wall, so people in the street see its crown. */
function plant(edge: Wall, depth: number, random: () => number): Tree | null {
  if (random() > YARD.tree) return null
  const along = fraction(0.25, 0.75, random())
  const away = Math.min(depth * 0.55, 2.1)
  return {
    x: fraction(edge.ax, edge.bx, along) - edge.out[0] * away,
    y: fraction(edge.ay, edge.by, along) - edge.out[1] * away,
    radius: 1.2 + random() * 0.9,
    palm: random() < YARD.palms,
    turn: random() * Math.PI,
  }
}
