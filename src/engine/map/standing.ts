import { COLOURS, LIGHT, TREES } from '@/config/map.ts'
import { blocksOf } from '@/shared/blocks.ts'
import type { Tile } from '@/shared/tile.ts'
import { buildBuildings, type BuildingGroup } from './building-shapes.ts'
import type { Bounds } from './camera.ts'
import type { ColouredPath } from './paths.ts'
import { plantMapped, plantMedians, plantTrees } from '@/engine/world/planting.ts'
import { buildTrees, type TreeShapes } from './trees.ts'

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/** Everything on a tile that stands up: buildings and trees. */
export interface Standing {
  /** Includes shadows and leaning roofs, so it's larger than the tile. */
  readonly bounds: Bounds
  readonly fine: boolean
  readonly low: BuildingGroup
  readonly tall: readonly BuildingGroup[]
  readonly trees: TreeShapes
}

export function buildStanding(tile: Tile, fine: boolean): Standing {
  const trees = [...plantTrees(tile), ...plantMedians(tile), ...plantMapped(tile)].sort(
    (a, b) => b.y - a.y,
  )
  const buildings = tile.buildings.flatMap(blocksOf)
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  const include = (x: number, y: number, height: number, radius = 1): void => {
    x0 = Math.min(x0, x - radius)
    y0 = Math.min(y0, y - radius)
    x1 = Math.max(x1, x + radius + height * LIGHT.shadowEast)
    y1 = Math.max(y1, y + radius + height * Math.max(LIGHT.lean, LIGHT.shadowNorth))
  }
  for (const { rings, height } of buildings) {
    const ring = rings[0] ?? []
    for (let i = 0; i < ring.length; i += 2) include(ring[i] ?? 0, ring[i + 1] ?? 0, height + 3)
  }
  for (const tree of trees) include(tree.x, tree.y, TREES.height, tree.radius * 1.3)
  return {
    bounds: { x0, y0, x1, y1 },
    fine,
    ...buildBuildings(buildings, fine),
    trees: buildTrees(trees),
  }
}

const fill = (context: Context, paths: readonly ColouredPath[], rule?: CanvasFillRule): void => {
  for (const { path, colour } of paths) {
    context.fillStyle = colour
    context.fill(path, rule)
  }
}

/** Shadows on the ground. They go under all buildings, also under those of other tiles. */
export function drawShade(context: Context, { low, trees }: Standing): void {
  context.fillStyle = COLOURS.shadow
  context.fill(low.shadows)
  context.fill(trees.shadows)
}

export function drawStanding(context: Context, { low, tall, trees, fine }: Standing): void {
  drawGroup(context, low, fine)
  drawTrees(context, trees, fine)
  for (const group of tall) {
    // A tall building also darkens the roofs next to it.
    context.fillStyle = COLOURS.shadow
    context.fill(group.shadows)
    drawGroup(context, group, fine)
  }
}

function drawGroup(context: Context, group: BuildingGroup, fine: boolean): void {
  fill(context, group.walls)
  if (fine) {
    context.fillStyle = COLOURS.window
    context.fill(group.windows)
  }
  fill(context, group.roofs, 'evenodd')
  if (!fine) return
  context.strokeStyle = COLOURS.roofEdge
  context.lineWidth = 0.35
  for (const { path } of group.roofs) context.stroke(path)
  fill(context, group.roofItems.walls)
  fill(context, group.roofItems.tops)
}

function drawTrees(context: Context, trees: TreeShapes, fine: boolean): void {
  trees.crowns.forEach((path, i) => {
    context.fillStyle = TREES.colours[i] ?? TREES.colours[0]
    context.fill(path)
  })
  if (!fine) {
    context.fillStyle = TREES.palm[0]
    context.fill(trees.palmDots)
    return
  }
  context.lineCap = 'round'
  trees.leaves.forEach((path, i) => {
    context.strokeStyle = TREES.palm[i] ?? TREES.palm[0]
    context.lineWidth = i === 0 ? 0.8 : 0.5
    context.stroke(path)
  })
}
