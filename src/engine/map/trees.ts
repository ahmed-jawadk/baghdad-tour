import { LIGHT, TREES } from '@/config/map.ts'
import type { Tree } from '@/engine/world/planting.ts'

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
