/** Who may drive into a junction. Two ways that cross are never used at the same time. */
import { DRIVING, LIGHTS } from '@/config/traffic.ts'
import type { Crosser, Crossing } from './road-net.ts'

export type Light = 'red' | 'amber' | 'green'

const HALF_CYCLE = LIGHTS.green + LIGHTS.amber + LIGHTS.allRed

/** What a light shows. Every crossing starts at another moment, so the city doesn't change all at once. */
export function lightAt(crossing: number, phase: 0 | 1, seconds: number): Light {
  const time = (seconds + crossing * 7.3 + phase * HALF_CYCLE) % (HALF_CYCLE * 2)
  if (time < LIGHTS.green) return 'green'
  return time < LIGHTS.green + LIGHTS.amber ? 'amber' : 'red'
}

/** Metres that stay free between two vehicles on a junction. */
const FREE = 0.45

function meet(a: readonly number[], b: readonly number[], reach: number): boolean {
  for (let i = 0; i < a.length; i += 2)
    for (let j = 0; j < b.length; j += 2)
      if (Math.hypot((a[i] ?? 0) - (b[j] ?? 0), (a[i + 1] ?? 0) - (b[j + 1] ?? 0)) < reach)
        return true
  return false
}

const cross = (a: Crossing, aHalf: number, b: Crossing, bHalf: number): boolean =>
  // Behind each other is no conflict: they simply keep their distance.
  !(a.from === b.from && a.back === b.back) && meet(a.line, b.line, aHalf + bHalf + FREE)

const wayOf = (crosser: Crosser, { node }: Crossing): Crossing | undefined =>
  crosser.crossings.find((c) => c.node === node)

/** Somebody on two wheels who doesn't know our rules: you. */
export interface Rider {
  readonly x: number
  readonly y: number
  readonly vx: number
  readonly vy: number
}

/** True when you will be on this way during the next seconds. */
function cutsOff(rider: Rider, { line }: Crossing, half: number): boolean {
  if (Math.hypot(rider.vx, rider.vy) < 1.5) return false
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = line
  // From behind you can see the vehicle turn, so it doesn't wait for you.
  const behind = (x1 - x0) * (rider.x - x0) + (y1 - y0) * (rider.y - y0) < 0
  const same = (x1 - x0) * rider.vx + (y1 - y0) * rider.vy > 0
  if (behind && same) return false
  const ahead: number[] = []
  for (let t = 0; t <= DRIVING.giveWay * 0.8; t += 0.25)
    ahead.push(rider.x + rider.vx * t, rider.y + rider.vy * t)
  return meet(line, ahead, half + 0.9)
}

/**
 * Asks for the junction. Whoever is on it goes first, then somebody who has waited for long, then traffic of bigger
 * streets, then whoever came first. Without patience, a busy street would never let anybody in, and four polite drivers
 * would wait forever.
 */
export function mayEnter(crosser: Crosser, crossing: Crossing, rider: Rider | null): boolean {
  const { node, from } = crossing
  const { waited } = crosser
  if (node.holders.has(crosser)) return true
  const [brave, reckless] = DRIVING.patience
  if (waited < reckless)
    for (const holder of node.holders) {
      const way = wayOf(holder, crossing)
      if (way && cross(crossing, crosser.half, way, holder.half)) return false
    }
  for (const other of node.coming) {
    if (other === crosser || other.held) continue
    const older = other.waited > brave && other.waited > waited
    if (!older && waited >= brave) continue
    const way = wayOf(other, crossing)
    if (!way || (!older && way.from.rank <= from.rank)) continue
    const seconds = (way.enter - other.along) / Math.max(1, other.speed)
    if (seconds < DRIVING.giveWay && cross(crossing, crosser.half, way, other.half)) return false
  }
  if (waited < brave && rider && cutsOff(rider, crossing, crosser.half)) return false
  node.holders.add(crosser)
  return true
}

/** Forgets a vehicle that has passed the junction or left the city. */
export function release(crosser: Crosser, { node }: Crossing): void {
  node.holders.delete(crosser)
  node.coming.delete(crosser)
}
