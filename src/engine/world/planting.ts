import { KNOWN_TREE, MEDIAN_TREES, STREET_TREES } from '@/config/city.ts'
import { TREES } from '@/config/map.ts'
import { distanceToLine, insideShape } from '@/engine/world/geometry.ts'
import { cutsAcross } from '@/engine/world/medians.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import {
  TILE_SIZE,
  type AreaKind,
  type Coordinates,
  type RoadPiece,
  type Tile,
} from '@/shared/tile.ts'

export interface Tree {
  readonly x: number
  readonly y: number
  readonly radius: number
  readonly palm: boolean
  readonly turn: number
}

/** Lakes, squares and pitches often lie inside a park. No trees grow there. */
const WITHOUT_TREES: readonly AreaKind[] = ['water', 'plaza', 'sport']

/** Trees that somebody put on the map. The pipeline already moved them out of the way of our streets. */
export function plantMapped({ trees: { palms, leafy } }: Tile): Tree[] {
  const plant = (points: readonly number[], palm: boolean): Tree[] =>
    Array.from({ length: points.length / 2 }, (_, i) => {
      const [x, y] = [points[i * 2] ?? 0, points[i * 2 + 1] ?? 0]
      const random = seededRandom(seedFromPosition(x, y))
      const radius = palm ? 2.3 + random() * 0.9 : 1.9 + random() * 1.5
      return { x, y, radius, palm, turn: random() * Math.PI }
    })
  return [...plant(palms, true), ...plant(leafy, false)]
}

/** True near a tree from the map. Where somebody counted the trees, we don't add our own between them. */
function nearKnown({ trees }: Tile, x: number, y: number): boolean {
  return [trees.palms, trees.leafy].some((points) => {
    for (let i = 0; i < points.length; i += 2)
      if (Math.hypot((points[i] ?? 0) - x, (points[i + 1] ?? 0) - y) < KNOWN_TREE) return true
    return false
  })
}

/** Palms and some other trees in the strip between both directions of a street, and in the middle of roundabouts. */
export function plantMedians(tile: Tile): Tree[] {
  const { every, filled, palms, narrowest, pairs } = MEDIAN_TREES
  return tile.medians.flatMap((rings) =>
    cutsAcross(rings, every).flatMap(({ ax, ay, bx, by, width }) => {
      if (width < narrowest) return []
      return (width > pairs ? [0.25, 0.75] : [0.5]).flatMap((share) => {
        const [x, y] = [ax + (bx - ax) * share, ay + (by - ay) * share]
        const random = seededRandom(seedFromPosition(x, y))
        if (random() > filled || nearKnown(tile, x, y)) return []
        if (tile.lamps.some((lamp) => Math.hypot(lamp.x - x, lamp.y - y) < 2)) return []
        const palm = random() < palms
        // A round crown in a narrow strip would hang into both lanes at the height of a bus.
        const radius = palm ? 2.2 + random() * 0.8 : Math.min(1.3 + random(), width * 0.7)
        return [{ x, y, radius, palm, turn: random() * Math.PI }]
      })
    }),
  )
}

/**
 * Fills parks, palm groves and cemeteries with trees. The map only knows where a park is, not every tree in it,
 * so the positions are ours. The same place always gets the same trees.
 */
export function plantTrees(tile: Tile): Tree[] {
  const trees: Tree[] = []
  const [west, south] = [tile.tx * TILE_SIZE, tile.ty * TILE_SIZE]
  const open = tile.areas.filter((area) => WITHOUT_TREES.includes(area.kind))
  for (const { kind, rings } of tile.areas) {
    if (kind !== 'park' && kind !== 'grove' && kind !== 'cemetery') continue
    const { spacing, filled, palms } = TREES[kind]
    const xs = (rings[0] ?? []).filter((_, i) => i % 2 === 0)
    const ys = (rings[0] ?? []).filter((_, i) => i % 2 === 1)
    // Count spots from the tile corner, so two parts of one park don't share trees.
    const first = (low: number, origin: number): number =>
      origin + Math.floor((low - origin) / spacing) * spacing
    for (let gx = first(Math.min(...xs), west); gx < Math.max(...xs); gx += spacing) {
      for (let gy = first(Math.min(...ys), south); gy < Math.max(...ys); gy += spacing) {
        const random = seededRandom(seedFromPosition(gx, gy))
        if (random() > filled) continue
        const x = gx + (0.15 + random() * 0.7) * spacing
        const y = gy + (0.15 + random() * 0.7) * spacing
        const radius = 2 + random() * 1.8
        const palm = random() < palms
        if (!insideShape(x, y, rings) || open.some((area) => insideShape(x, y, area.rings)))
          continue
        if (nearKnown(tile, x, y)) continue
        if (isFree(tile, x, y, radius)) trees.push({ x, y, radius, palm, turn: random() * Math.PI })
      }
    }
  }
  return trees.sort((a, b) => b.y - a.y)
}

const isFree = (tile: Tile, x: number, y: number, radius: number): boolean =>
  !tile.roads.some(
    (road) => road.level >= 0 && distanceToLine(x, y, road.points) < road.width / 2 + radius * 0.6,
  ) &&
  !tile.buildings.some(
    ({ rings, landmark }) =>
      insideShape(x, y, rings) || (landmark && distanceToEdge(x, y, rings[0] ?? []) < radius),
  )

/** A crown must not reach into a famous place. */
const distanceToEdge = (x: number, y: number, outline: Coordinates): number =>
  distanceToLine(x, y, [...outline, ...outline.slice(0, 2)])

/** The columns of Al-Rashid Street stand where other streets have their trees. In metres. */
const CLEAR_OF_COLUMNS = 7
const besideColumns = ({ buildings }: Tile, x: number, y: number): boolean =>
  buildings.some(({ style, rings: [outline = []] }) => {
    if (style !== 'arcade') return false
    const closed = [...outline, ...outline.slice(0, 2)]
    return distanceToLine(x, y, closed) < CLEAR_OF_COLUMNS
  })

const LINED_WITH_TREES = ['primary', 'secondary', 'tertiary']

/** Trees on the pavement of main streets, and here and there in the open space between houses. Positions are ours. */
export function plantStreetTrees(tile: Tile): Tree[] {
  const trees: Tree[] = []
  const add = (x: number, y: number, random: () => number): void => {
    const radius = 1.7 + random() * 1.5
    if (!isFree(tile, x, y, radius) || tile.areas.some((a) => insideShape(x, y, a.rings))) return
    if (besideColumns(tile, x, y) || nearKnown(tile, x, y)) return
    if (tile.medians.some((rings) => insideShape(x, y, rings))) return
    trees.push({ x, y, radius, palm: random() < STREET_TREES.palms, turn: random() * Math.PI })
  }
  const lined = tile.roads.filter(
    (r) => r.level === 0 && !r.heights && !r.link && LINED_WITH_TREES.includes(r.kind),
  )
  for (const road of lined) alongRoad(road, add)
  for (let i = 0; i < STREET_TREES.inYards; i++) {
    const random = seededRandom(seedFromPosition(tile.tx * TILE_SIZE + i, tile.ty * TILE_SIZE - i))
    add((tile.tx + random()) * TILE_SIZE, (tile.ty + random()) * TILE_SIZE, random)
  }
  return trees
}

function alongRoad(
  { points, width }: RoadPiece,
  add: (x: number, y: number, random: () => number) => void,
): void {
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i, i + 4)
    const length = Math.hypot(bx - ax, by - ay)
    for (let along = STREET_TREES.spacing / 2; along < length; along += STREET_TREES.spacing) {
      const [x, y] = [ax + ((bx - ax) * along) / length, ay + ((by - ay) * along) / length]
      for (const side of [1, -1]) {
        const random = seededRandom(seedFromPosition(x + side, y))
        if (random() > STREET_TREES.filled) continue
        const away = (width / 2 + 1.7) * side
        add(x - ((by - ay) / length) * away, y + ((bx - ax) / length) * away, random)
      }
    }
  }
}
