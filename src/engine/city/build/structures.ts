import { GROUND_COLOURS, LAYERS, RIVER } from '@/config/city.ts'
import { insideShape } from '@/engine/world/geometry.ts'
import type { RoadPiece, Tile } from '@/shared/tile.ts'
import type { BoxWriter } from './box-writer.ts'
import {
  addStrip,
  cutAt,
  isDriven,
  markJunctions,
  onTileBorder,
  roadLayer,
  SUNKEN_FROM,
  surfaceHeight,
} from './ground.ts'
import { rgb, type Corner, type Detail, type MeshWriter, type Rgb } from './mesh-writer.ts'
import {
  besideModels,
  bridgeRailings,
  CUT_EDGE,
  DECK_EDGE,
  modelledBridges,
  RAILING,
  runs,
  underpassRailings,
  type ModelledBridges,
  type Railing,
} from './railings.ts'
import { beside, ribbon, type RibbonStop } from './ribbon.ts'

/** Thickness of a bridge deck. */
export const DECK = 1.3
const RAILING_THICK = 0.22
const PIER_EVERY = 30
/** Metres along the road, and the share of the deck that a pier is wide. */
const PIER = { long: 1.3, share: 0.75 } as const
/** Where a street lies below the middle of a bridge, two columns stand beside it and carry a beam. */
const COLUMN = { size: 1.1, aside: 9, beam: 1.1 } as const
/** Two decks this close in height are one surface. */
const JOINED = 0.4
/** Metres that stay free between a street and a pier, and above a street: what a beam should leave, and must leave. */
const FREE = { beside: 0.6, above: 4.6, beam: 2.6 } as const
/** Clear height inside an underpass. */
const TUNNEL_CLEAR = 4.7
const NOTHING: Detail = [0, 0, 0, 0]
const FLAT = [NOTHING, NOTHING, NOTHING, NOTHING] as const

/** A wall along a road, `side` metres left of its middle. It is seen from the outside, or from the road when `inward`. */
function addSide(
  mesh: MeshWriter,
  stops: readonly RibbonStop[],
  side: number,
  levels: (stop: RibbonStop) => readonly [low: number, high: number],
  colour: Rgb,
  inward = false,
): void {
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i] as RibbonStop, stops[i + 1] as RibbonStop]
    const [aLow, aHigh] = levels(a)
    const [bLow, bHigh] = levels(b)
    if (aHigh - aLow < 0.02 && bHigh - bLow < 0.02) continue
    const [ax, ay] = beside(a, side)
    const [bx, by] = beside(b, side)
    const length = Math.hypot(bx - ax, by - ay) || 1
    // Seen from the right-hand side of the direction of travel the wall runs from a to b.
    const right = side < 0 !== inward
    const normal: Corner = right
      ? [(by - ay) / length, (ax - bx) / length, 0]
      : [(ay - by) / length, (bx - ax) / length, 0]
    const from: readonly [Corner, Corner] = [
      [ax, ay, aLow],
      [ax, ay, aHigh],
    ]
    const to: readonly [Corner, Corner] = [
      [bx, by, bLow],
      [bx, by, bHigh],
    ]
    const corners = right
      ? ([from[0], to[0], to[1], from[1]] as const)
      : ([to[0], from[0], from[1], to[1]] as const)
    mesh.quad(corners, normal, colour, 'concrete', FLAT)
  }
}

/** A flat strip between two distances from the middle, seen from above or from below. */
function addPlate(
  mesh: MeshWriter,
  stops: readonly RibbonStop[],
  left: number,
  right: number,
  height: (stop: RibbonStop) => number,
  colour: Rgb,
  facing: 1 | -1,
): void {
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i] as RibbonStop, stops[i + 1] as RibbonStop]
    const al: Corner = [...beside(a, left), height(a)]
    const ar: Corner = [...beside(a, right), height(a)]
    const bl: Corner = [...beside(b, left), height(b)]
    const br: Corner = [...beside(b, right), height(b)]
    mesh.quad(
      facing === 1 ? [ar, br, bl, al] : [al, bl, br, ar],
      [0, 0, facing],
      colour,
      'concrete',
      FLAT,
    )
  }
}

/** A low wall that you can see from both sides, standing on `foot`. */
function addRailing(
  mesh: MeshWriter,
  { side, stops }: Railing,
  foot: (stop: RibbonStop) => number,
  colour: Rgb,
): void {
  const inner = side - Math.sign(side) * RAILING_THICK
  const [left, right] = side > 0 ? [side, inner] : [inner, side]
  const wall = (stop: RibbonStop): readonly [number, number] => [foot(stop), foot(stop) + RAILING]
  addSide(mesh, stops, side, wall, colour)
  addSide(mesh, stops, inner, wall, colour, true)
  addPlate(mesh, stops, left, right, (s) => foot(s) + RAILING, colour, 1)
  // Both ends, so that an opening doesn't show a hollow wall.
  for (const [end, next] of [
    [stops[0], stops[1]],
    [stops.at(-1), stops.at(-2)],
  ] as const) {
    if (!end || !next) continue
    const length = Math.hypot(end.x - next.x, end.y - next.y) || 1
    const out: Corner = [(end.x - next.x) / length, (end.y - next.y) / length, 0]
    const [low, high] = wall(end)
    const [a, b] = [beside(end, left), beside(end, right)]
    // The side that lies on the left for somebody who looks at the end from outside.
    const swap = (a[0] - b[0]) * out[1] - (a[1] - b[1]) * out[0] < 0
    const [p, q] = swap ? [b, a] : [a, b]
    mesh.quad(
      [
        [...p, low],
        [...q, low],
        [...q, high],
        [...p, high],
      ],
      out,
      colour,
      'concrete',
      FLAT,
    )
  }
}

/**
 * Bridges get a deck with railings and piers. Ramps get walls down to the ground. Where a famous bridge has its own
 * model, only the deck is left.
 */
export function addBridges(
  mesh: MeshWriter,
  boxes: BoxWriter,
  tile: Tile,
  around: readonly RoadPiece[],
): void {
  const colour = rgb(GROUND_COLOURS.concrete)
  const models = modelledBridges(tile.buildings)
  for (const road of tile.roads) {
    if (!road.heights || road.level < 0) continue
    const half = road.width / 2 + DECK_EDGE
    for (const railing of bridgeRailings(road, around, models))
      addRailing(mesh, railing, (s) => s.height, colour)
    for (const stops of cutAt(ribbon(road.points, road.heights), (h) => h >= SUNKEN_FROM)) {
      const bridge = road.level > 0
      const under = ({ height }: RibbonStop): number =>
        bridge ? Math.min(height, Math.max(height - DECK, -0.3)) : -0.3
      for (const part of besideModels(stops, models))
        for (const side of [half, -half])
          addSide(mesh, part, side, (s) => [under(s), s.height + (bridge ? 0 : 0.1)], colour)
      // The deck is wider than the road on it. Without this, you could look through a gap beside the railing.
      for (const run of runs(stops, (s) => s.height > 0.2))
        addPlate(mesh, run, half, -half, (s) => s.height, colour, 1)
      if (!bridge) continue
      addPlate(mesh, stops, half, -half, under, colour, -1)
      if (isDriven(road)) addPiers(boxes, stops, { road, half, tile, around, models, colour })
    }
  }
}

interface Bridge {
  readonly road: RoadPiece
  /** Half the width of the deck. */
  readonly half: number
  readonly tile: Tile
  readonly around: readonly RoadPiece[]
  readonly models: ModelledBridges
  readonly colour: Rgb
}

/**
 * Piers below a bridge, but never in the way of a street or of another bridge that passes below. When the lower road
 * runs along right below this one, as on the two-storey bridge, columns on both sides carry the upper deck. A famous
 * bridge has its piers in its model.
 */
function addPiers(
  boxes: BoxWriter,
  stops: readonly RibbonStop[],
  { road, half, tile, around, models, colour }: Bridge,
): void {
  const water = tile.areas.filter((a) => a.kind === 'water')
  const others = around.filter((r) => r !== road && (r.level > 0 || r.kind !== 'path'))
  let next = PIER_EVERY / 2
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i] as RibbonStop, stops[i + 1] as RibbonStop]
    const turn = Math.atan2(b.y - a.y, b.x - a.x)
    for (; next < b.along; next += PIER_EVERY) {
      const t = (next - a.along) / (b.along - a.along)
      const [x, y] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]
      const top = a.height + (b.height - a.height) * t - DECK
      if (top < 1.5 || models.some((rings) => insideShape(x, y, rings))) continue
      const beside = (aside: number): [number, number] => [
        x - Math.sin(turn) * aside,
        y + Math.cos(turn) * aside,
      ]
      /** The highest street that something this wide would stand in, or null when the place is free. */
      const streetAt = (aside: number, wide: number): number | null => {
        let highest: number | null = null
        for (let step = -1; step <= 1; step += 0.25)
          for (const other of others) {
            const height = surfaceHeight(other, ...beside(aside + (step * wide) / 2), -FREE.beside)
            // A road at the same height joins this one, and the pier ends below both.
            if (height !== null && height < top + DECK - JOINED)
              highest = Math.max(highest ?? height, height)
          }
        return highest
      }
      const stand = (aside: number, length: number, depth: number, up: number): void => {
        const [px, py] = beside(aside)
        const bottom = water.some(({ rings }) => insideShape(px, py, rings))
          ? RIVER.level - 2
          : -0.3
        boxes.add({ x: px, y: py, bottom, length, depth, height: up - bottom, turn, colour })
      }
      const wide = half * 2 * PIER.share
      const street = streetAt(0, wide)
      if (street === null) {
        stand(0, PIER.long, wide, top + 0.1)
        continue
      }
      // Where two ramps are about to meet, there is no room for a beam between them.
      if (top - street < FREE.beam) continue
      const [left, right] = [1, -1].map((side) => {
        for (let aside = COLUMN.size / 2; aside < half + COLUMN.aside; aside += 0.25)
          if (streetAt(side * aside, COLUMN.size) === null) return side * aside
        return null
      })
      // A bridge that crosses a wide street jumps over it without a pier.
      if (left == null || right == null) continue
      // Low above the street, the beam hides in the deck.
      const low = Math.max(top - COLUMN.beam, Math.min(top + 0.2, street + FREE.above))
      const high = top + DECK - 0.15
      for (const aside of [left, right]) stand(aside, COLUMN.size, COLUMN.size, high)
      const [px, py] = beside((left + right) / 2)
      boxes.add({
        ...{ x: px, y: py, bottom: low, height: high - 0.05 - low, turn, colour },
        length: COLUMN.size - 0.1,
        depth: left - right,
      })
    }
  }
}

export interface SunkenMeshes {
  /** Road surface below the ground. */
  readonly floor: MeshWriter
  readonly walls: MeshWriter
  /** Low walls at street level around an open underpass. They belong to the buildings, not to the hole. */
  readonly railings: MeshWriter
  /** Invisible lids that open the ground above a sunken road. */
  readonly openings: MeshWriter
}

/** The wall stands on solid ground beside the cut, not above it. */
const outside = ({ side, stops }: Railing): Railing => ({
  side: side + Math.sign(side) * RAILING_THICK,
  stops,
})

/** Underpasses: the road surface, the walls beside it, and the ceiling where the city passes over it. */
export function addSunken(
  meshes: SunkenMeshes,
  roads: readonly RoadPiece[],
  around: readonly RoadPiece[],
): void {
  const concrete = rgb(GROUND_COLOURS.concrete)
  const asphalt = rgb(GROUND_COLOURS.asphalt)
  for (const road of roads) {
    if (!road.heights || !isDriven(road)) continue
    const half = road.width / 2 + CUT_EDGE
    for (const railing of underpassRailings(road, around))
      addRailing(meshes.railings, outside(railing), () => 0, concrete)
    for (const stops of cutAt(ribbon(road.points, road.heights), (h) => h < SUNKEN_FROM)) {
      // The same few centimetres as on the street, so there is no edge where the road goes down.
      const strip = { half, lift: roadLayer(road), width: road.width }
      addStrip(meshes.floor, markJunctions(road, stops, around), strip, asphalt, 'asphalt')
      const covered = road.tunnel
      const top = (s: RibbonStop): number =>
        covered ? Math.min(-0.05, s.height + TUNNEL_CLEAR) : 0.02
      for (const side of [half, -half])
        addSide(meshes.walls, stops, side, (s) => [s.height, top(s)], concrete, true)
      if (covered) {
        addPlate(meshes.walls, stops, half, -half, top, concrete, -1)
        // Seen from the sun: without a roof, light would shine into the tunnel.
        addPlate(meshes.walls, stops, half, -half, () => -0.04, concrete, 1)
        addPortals(meshes.walls, stops, half, top, concrete)
      } else {
        const lid = { half, lift: 0, width: 0 }
        const flat = stops.map((s) => ({ ...s, height: LAYERS.opening }))
        addStrip(meshes.openings, flat, lid, concrete, 'plain')
      }
    }
  }
}

/** The wall above both ends of a tunnel. A tunnel that only crosses a tile border has no end there. */
function addPortals(
  mesh: MeshWriter,
  stops: readonly RibbonStop[],
  half: number,
  top: (stop: RibbonStop) => number,
  colour: Rgb,
): void {
  const ends = [
    [stops[0], stops[1]],
    [stops.at(-1), stops.at(-2)],
  ] as const
  for (const [end, next] of ends) {
    if (!end || !next || onTileBorder(end.x) || onTileBorder(end.y)) continue
    const length = Math.hypot(end.x - next.x, end.y - next.y) || 1
    const out: Corner = [(end.x - next.x) / length, (end.y - next.y) / length, 0]
    // The left side, for somebody who looks at the portal from outside.
    const [lx, ly] = [out[1], -out[0]]
    const low = top(end)
    mesh.quad(
      [
        [end.x + lx * half, end.y + ly * half, low],
        [end.x - lx * half, end.y - ly * half, low],
        [end.x - lx * half, end.y - ly * half, 0.02],
        [end.x + lx * half, end.y + ly * half, 0.02],
      ],
      out,
      colour,
      'concrete',
      FLAT,
    )
  }
}
