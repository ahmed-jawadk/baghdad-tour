import { STREET_TREES } from '@/config/city.ts'
import { TREES } from '@/config/map.ts'
import { distanceToLine, insideShape } from '@/engine/world/geometry.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import { TILE_SIZE, type AreaKind, type RoadPiece, type Tile } from '@/shared/tile.ts'

export interface Tree {
  readonly x: number
  readonly y: number
  readonly radius: number
  readonly palm: boolean
  readonly turn: number
}

/** Lakes, squares and pitches often lie inside a park. No trees grow there. */
const WITHOUT_TREES: readonly AreaKind[] = ['water', 'plaza', 'sport']

/**
 * Fills parks and palm groves with trees. The map only knows where a park is, not every tree in it,
 * so the positions are ours. The same place always gets the same trees.
 */
export function plantTrees(tile: Tile): Tree[] {
  const trees: Tree[] = []
  const [west, south] = [tile.tx * TILE_SIZE, tile.ty * TILE_SIZE]
  const open = tile.areas.filter((area) => WITHOUT_TREES.includes(area.kind))
  for (const { kind, rings } of tile.areas) {
    if (kind !== 'park' && kind !== 'grove') continue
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
        if (isFree(tile, x, y, radius)) trees.push({ x, y, radius, palm, turn: random() * Math.PI })
      }
    }
  }
  return trees.sort((a, b) => b.y - a.y)
}

const isFree = (tile: Tile, x: number, y: number, radius: number): boolean =>
  !tile.roads.some(
    (road) => road.level >= 0 && distanceToLine(x, y, road.points) < road.width / 2 + radius * 0.6,
  ) && !tile.buildings.some((building) => insideShape(x, y, building.rings))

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
    if (besideColumns(tile, x, y)) return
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
