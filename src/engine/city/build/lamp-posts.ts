import { LAMP_POSTS } from '@/config/street-life.ts'
import type { Lamp } from '@/shared/tile.ts'
import type { BoxWriter } from './box-writer.ts'
import { rgb } from './mesh-writer.ts'

/** Street lamps that stand on the map: a high post with one or two arms, or a small lantern beside a path. */
export function addLampPosts(boxes: BoxWriter, lamps: readonly Lamp[]): void {
  const { post, arm, head, lantern } = LAMP_POSTS
  const [steel, glass] = [rgb(LAMP_POSTS.steel), rgb(LAMP_POSTS.glass)]
  for (const { x, y, height, turn, double } of lamps) {
    const place = { x, y, turn, colour: steel }
    if (height < LAMP_POSTS.armFrom) {
      const foot = height - lantern.height
      boxes.add({ ...place, bottom: 0, length: lantern.post, depth: lantern.post, height: foot })
      const size = { length: lantern.width, depth: lantern.width, height: lantern.height }
      boxes.add({ ...place, ...size, bottom: foot, colour: glass })
      boxes.add({ ...place, ...size, bottom: height, height: 0.06 })
      continue
    }
    const base = { length: post.base, depth: post.base, height: post.baseHeight }
    boxes.add({ ...place, ...base, bottom: 0 })
    boxes.add({ ...place, bottom: 0, length: post.width, depth: post.width, height })
    for (const way of double ? [turn, turn + Math.PI] : [turn]) {
      const [east, north] = [Math.cos(way), Math.sin(way)]
      const along = (metres: number): { x: number; y: number; turn: number } => ({
        ...{ x: x + east * metres, y: y + north * metres, turn: way },
      })
      const beam = { length: arm.length, depth: arm.width, height: arm.width }
      boxes.add({ ...along(arm.length / 2), ...beam, bottom: height - arm.width, colour: steel })
      const lamp = { length: head.length, depth: head.width, height: head.height }
      const out = along(arm.length + head.length / 2 - 0.1)
      boxes.add({ ...out, ...lamp, bottom: height - head.height, colour: steel })
      boxes.add({
        ...{ ...out, bottom: height - head.height - 0.03, colour: glass },
        ...{ length: head.length * 0.7, depth: head.width * 0.7, height: 0.04 },
      })
    }
  }
}
