/** The fence around a park: brick posts with a crown of stone, and green panels of small squares on a low wall. */
import { PARK_FENCE } from '@/config/park-fence.ts'
import { distanceToLine } from '@/engine/world/geometry.ts'
import type { Coordinates } from '@/shared/tile.ts'
import { THIN_BRICKS, type BoxWriter } from './box-writer.ts'
import { rgb } from './mesh-writer.ts'

interface FenceBoxes {
  /** Seen from far away, only from close by, and see-through. */
  readonly boxes: BoxWriter
  readonly fine: BoxWriter
  readonly railings: BoxWriter
}

export function addParkFences(
  { boxes, fine, railings }: FenceBoxes,
  fences: readonly Coordinates[],
): void {
  const { every, post, crown, stone, base, panel } = PARK_FENCE
  const [bricks, top, wall, green] = [post.colour, stone, base.colour, panel.colour].map(rgb) as [
    ReturnType<typeof rgb>,
    ReturnType<typeof rgb>,
    ReturnType<typeof rgb>,
    ReturnType<typeof rgb>,
  ]
  const addPost = (x: number, y: number, turn: number): void => {
    const place = { x, y, turn }
    boxes.add({
      ...{ ...place, bottom: -0.1, height: post.high + 0.1, colour: bricks },
      ...{ length: post.wide, depth: post.wide, finish: 'masonry', picture: THIN_BRICKS },
    })
    let up: number = post.high
    crown.forEach(([wide, high], step) => {
      // The widest step is what you see of the crown from far away.
      const list = step === 1 ? boxes : fine
      list.add({ ...place, bottom: up, length: wide, depth: wide, height: high, colour: top })
      up += high
    })
  }
  for (const line of fences)
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [ax = 0, ay = 0, bx = 0, by = 0] = line.slice(i, i + 4)
      const length = Math.hypot(bx - ax, by - ay)
      if (length < 0.05) continue
      const turn = Math.atan2(by - ay, bx - ax)
      const gaps = Math.max(1, Math.round(length / every))
      const wide = length / gaps
      const at = (share: number): { x: number; y: number } => ({
        x: ax + (bx - ax) * share,
        y: ay + (by - ay) * share,
      })
      // The next piece brings the post at its own beginning.
      const last = i + 5 > line.length
      for (let k = 0; k < gaps + (last ? 1 : 0); k++) {
        const { x, y } = at(k / gaps)
        addPost(x, y, turn)
      }
      boxes.add({
        ...{
          ...at(0.5),
          turn,
          bottom: -0.1,
          colour: wall,
          finish: 'masonry',
          picture: THIN_BRICKS,
        },
        ...{ length, depth: base.thick, height: base.high + 0.1 },
      })
      if (wide <= post.wide) continue
      for (let k = 0; k < gaps; k++)
        railings.add({
          ...{ ...at((k + 0.5) / gaps), turn, bottom: base.high, colour: green },
          ...{ length: wide - post.wide, depth: panel.thick, height: panel.top - base.high },
          finish: 'squares',
        })
    }
}

/** True where a trunk would grow through a fence. */
export const isOnFence = (x: number, y: number, fences: readonly Coordinates[]): boolean =>
  fences.some((line) => distanceToLine(x, y, line) < PARK_FENCE.tree)
