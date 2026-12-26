import { LIGHT, TREES } from '@/config/map.ts'
import { distanceToLine, insideShape } from '@/engine/world/geometry.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import { TILE_SIZE, type Tile } from '@/shared/tile.ts'

export interface Tree {
  readonly x: number
  readonly y: number
  readonly radius: number
  readonly palm: boolean
  readonly turn: number
}

/**
 * Fills parks and palm groves with trees. The map only knows where a park is, not every tree in it,
 * so the positions are ours. The same place always gets the same trees.
 */
export function plantTrees(tile: Tile): Tree[] {
  const trees: Tree[] = []
  const [west, south] = [tile.tx * TILE_SIZE, tile.ty * TILE_SIZE]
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
        if (insideShape(x, y, rings) && isFree(tile, x, y, radius))
          trees.push({ x, y, radius, palm, turn: random() * Math.PI })
      }
    }
  }
  return trees.sort((a, b) => b.y - a.y)
}

const isFree = (tile: Tile, x: number, y: number, radius: number): boolean =>
  !tile.roads.some(
    (road) => road.level >= 0 && distanceToLine(x, y, road.points) < road.width / 2 + radius * 0.6,
  ) && !tile.buildings.some((building) => insideShape(x, y, building.rings))

const circle = (path: Path2D, x: number, y: number, radius: number): void => {
  path.moveTo(x + radius, y)
  path.arc(x, y, radius, 0, Math.PI * 2)
}

const LEAVES = 9

export interface TreeShapes {
  /** Round crowns, from dark to sunny. */
  readonly crowns: readonly Path2D[]
  /** Palms from close by: lines from the middle, first the dark ones. */
  readonly leaves: readonly Path2D[]
  /** Palms from far away. */
  readonly palmDots: Path2D
  readonly shadows: Path2D
}

export function buildTrees(trees: readonly Tree[]): TreeShapes {
  const crowns = TREES.colours.map(() => new Path2D())
  const leaves = TREES.palm.map(() => new Path2D())
  const palmDots = new Path2D()
  const shadows = new Path2D()
  for (const { x, y, radius, palm, turn } of trees) {
    circle(
      shadows,
      x + TREES.height * LIGHT.shadowEast * 0.8,
      y + TREES.height * LIGHT.shadowNorth,
      radius * (palm ? 0.75 : 1),
    )
    const top = y + TREES.height * LIGHT.lean
    if (palm) {
      circle(palmDots, x, top, radius * 0.75)
      leaves.forEach((path, layer) => {
        const length = radius * (layer === 0 ? 1.25 : 1)
        for (let i = 0; i < LEAVES; i++) {
          const angle = turn + layer * 0.35 + (i / LEAVES) * Math.PI * 2
          path.moveTo(x, top)
          path.lineTo(x + Math.cos(angle) * length, top + Math.sin(angle) * length)
        }
      })
    } else {
      // Every lighter layer is smaller and sits closer to the sun.
      crowns.forEach((path, layer) =>
        circle(
          path,
          x + LIGHT.sunEast * radius * 0.28 * layer,
          top - radius * 0.1 * layer,
          radius * (1.1 - layer * 0.3),
        ),
      )
    }
  }
  return { crowns, leaves, palmDots, shadows }
}
