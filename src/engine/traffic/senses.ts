/** What a driver sees: the first thing that is in the way. */
import { DRIVING } from '@/config/traffic.ts'
import type { Path, PathSpot } from './path.ts'

/** Anything that takes up room in the street: a vehicle, the tram or you. */
export interface Mover {
  readonly x: number
  readonly y: number
  readonly up: number
  readonly vx: number
  readonly vy: number
  /** Circles behind each other that cover it, as a list of x and y, and their radius. */
  readonly circles: readonly number[]
  readonly half: number
  /** Metres from its middle to its front. */
  readonly reach: number
  readonly you: boolean
}

export interface Obstacle {
  readonly mover: Mover
  /** Free metres in front of the bumper. */
  readonly gap: number
  /** How fast it moves the same way as we do. Negative when it comes towards us. */
  readonly speed: number
  /** Metres to the right of our lane, or to the left when negative. */
  readonly side: number
}

/** A driver on a path. `shift` is how far to the right of its lane it is now, and `goal` where it wants to be. */
export interface Looker {
  readonly path: Path
  /** Where its front is. */
  readonly along: number
  readonly shift: number
  readonly goal: number
  readonly half: number
}

/** Streets that lie above each other don't meet. */
const OTHER_LEVEL = 2.4
const MOST = 40
const spot: PathSpot = { x: 0, y: 0, up: 0, dirX: 0, dirY: 1 }
/** The way ahead as points: x, y and the direction there. Used again for every driver, so nothing has to be thrown away. */
const way = new Float64Array(MOST * 4)

function seeWay({ path, along, shift, goal }: Looker, distance: number): number {
  const count = Math.min(MOST, Math.ceil(distance / DRIVING.lookStep) + 1)
  const change = Math.abs(goal - shift) * 3.5 + 1
  path.sample(along, DRIVING.lookStep, count, way)
  if (shift === 0 && goal === 0) return count
  for (let i = 0; i < count; i++) {
    const aside = shift + (goal - shift) * Math.min(1, (i * DRIVING.lookStep) / change)
    way[i * 4] = (way[i * 4] ?? 0) + (way[i * 4 + 3] ?? 0) * aside
    way[i * 4 + 1] = (way[i * 4 + 1] ?? 0) - (way[i * 4 + 2] ?? 0) * aside
  }
  return count
}

/** `ignore` is somebody we have waited for long enough. */
export function lookAhead(
  self: Looker & Mover,
  movers: readonly Mover[],
  distance: number,
  ignore: Mover | null,
): Obstacle | null {
  const count = seeWay(self, distance)
  let best: Obstacle | null = null
  // Every point of the way ahead lies in this circle, because no way is longer than its distance.
  const half = (count - 1) * DRIVING.lookStep * 0.5
  const middle = (count >> 1) * 4
  const [mx, my] = [way[middle] ?? 0, way[middle + 1] ?? 0]
  for (const mover of movers) {
    if (mover === self || mover === ignore) continue
    const near = self.half + mover.half + DRIVING.beside
    const soon = Math.hypot(mover.vx, mover.vy) * DRIVING.foresee
    const far = half + DRIVING.lookStep + mover.reach + near + soon
    const dx = mover.x - mx
    const dy = mover.y - my
    if (dx * dx + dy * dy > far * far || Math.abs(mover.up - self.up) > OTHER_LEVEL) continue
    // Somebody who drives the same way may be about to change into our lane, so look at where they will be, too.
    const same = mover.vx * (way[2] ?? 0) + mover.vy * (way[3] ?? 0) > 1
    const { length } = mover.circles
    for (let c = 0; c < (same ? length * 2 : length); c += 2) {
      const later = c < length ? 0 : DRIVING.foresee
      const x = (mover.circles[c % length] ?? 0) + mover.vx * later
      const y = (mover.circles[(c % length) + 1] ?? 0) + mover.vy * later
      for (let i = 0; i < count;) {
        const ahead = i * DRIVING.lookStep
        if (best && ahead - near > best.gap) break
        const ox = x - (way[i * 4] ?? 0)
        const oy = y - (way[i * 4 + 1] ?? 0)
        const away = Math.sqrt(ox * ox + oy * oy)
        if (away >= near) {
          // The next points are at most this much closer, so they can be skipped.
          i += Math.max(1, Math.floor((away - near) / DRIVING.lookStep))
          continue
        }
        const dx = way[i * 4 + 2] ?? 0
        const dy = way[i * 4 + 3] ?? 0
        // What is beside us or behind us doesn't stop us.
        if (i === 0 && ox * dx + oy * dy < 0) break
        const gap = Math.max(0, ahead + away - mover.half - 0.2)
        if (!best || gap < best.gap)
          best = {
            ...{ mover, gap, speed: mover.vx * dx + mover.vy * dy },
            side: ox * dy - oy * dx + self.shift,
          }
        break
      }
    }
  }
  return best
}

/**
 * True when nobody is where we would have to drive to pass something: from a little behind us to `distance` ahead,
 * `side` metres to the right of our lane.
 */
export function isFree(
  self: Looker & Mover,
  movers: readonly Mover[],
  side: number,
  distance: number,
  except: Mover,
): boolean {
  const [from, to] = [self.along - self.reach * 2 - 5, self.along + distance]
  self.path.at((from + to) / 2, spot)
  const [mx, my] = [spot.x, spot.y]
  for (const mover of movers) {
    if (mover === self || mover === except) continue
    const far = (to - from) / 2 + mover.reach + Math.abs(side) + self.half + mover.half
    if (Math.hypot(mover.x - mx, mover.y - my) > far) continue
    if (Math.abs(mover.up - self.up) > OTHER_LEVEL) continue
    for (let c = 0; c < mover.circles.length; c += 2) {
      const [x, y] = [mover.circles[c] ?? 0, mover.circles[c + 1] ?? 0]
      const along = self.path.nearest(x, y, from, to)
      self.path.at(along, spot)
      const [ox, oy] = [x - spot.x, y - spot.y]
      const right = ox * spot.dirY - oy * spot.dirX
      const ahead = ox * spot.dirX + oy * spot.dirY
      if (Math.abs(ahead) > 3) continue
      if (Math.abs(right - side) < self.half + mover.half + 0.15) return false
    }
  }
  return true
}
