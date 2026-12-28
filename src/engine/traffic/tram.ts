import { LAYERS, ROAD_RANK } from '@/config/city.ts'
import { DRIVING, TRAM, VEHICLE_TYPES } from '@/config/traffic.ts'
import { onTileBorder } from '@/engine/city/build/ground.ts'
import { Path } from './path.ts'
import { lookAhead, type Looker, type Mover } from './senses.ts'
import { coverWithCircles, poseOn, type Pose } from './pose.ts'
import { follow, type Street } from './vehicle.ts'

const TYPE = VEHICLE_TYPES.tram
/** The rails lie on the promenade. */
const RAILS_UP = LAYERS.roads + (ROAD_RANK.promenade + 0.5) * LAYERS.roadStep
/** Metres between the ends of two pieces of track that belong together. */
const SAME_PLACE = 0.2
/** Shorter than this is only the beginning of a track whose tiles are still loading. */
const SHORTEST = 60

/** Joins the pieces of track from all tiles to one line, or returns null while some of them are missing. */
export function joinTracks(pieces: readonly (readonly number[])[]): number[] | null {
  const rest = pieces.map((piece) => [...piece])
  let line = rest.shift()
  if (!line) return null
  const ends = (list: readonly number[]): [number, number, number, number] => [
    list[0] ?? 0,
    list[1] ?? 0,
    list.at(-2) ?? 0,
    list.at(-1) ?? 0,
  ]
  const turned = (list: readonly number[]): number[] =>
    Array.from({ length: list.length / 2 }, (_, i) => list.slice(i * 2, i * 2 + 2))
      .reverse()
      .flat()
  for (let found = true; found;) {
    found = false
    for (const [i, piece] of rest.entries())
      for (const next of [piece, turned(piece)]) {
        const [x0, y0, x1, y1] = ends(line)
        const [a, b, c, d] = ends(next)
        if (found) continue
        if (Math.hypot(a - x1, b - y1) < SAME_PLACE) line = [...line, ...next.slice(2)]
        else if (Math.hypot(c - x0, d - y0) < SAME_PLACE) line = [...next, ...line.slice(2)]
        else continue
        rest.splice(i, 1)
        found = true
      }
  }
  const complete = !ends(line).some(onTileBorder)
  // The same line in the same direction, no matter which tile came first.
  const [x0, , x1] = ends(line)
  return complete ? (x0 < x1 ? line : turned(line)) : null
}

/** ترام الرشيد: from ساحة الميدان to ساحة الرصافي and back. It has a cab at both ends and never turns around. */
export class Tram implements Mover, Looker {
  readonly you = false
  readonly half = TYPE.width / 2
  readonly reach = TYPE.length / 2
  readonly shift = 0
  readonly goal = 0
  readonly circles: number[] = []
  path: Path
  along: number
  speed = 0
  pose: Pose
  before: Pose
  braking = false
  vx = 0
  vy = 0
  private other: Path
  private waiting: number = TRAM.wait / 2
  private rung = 0

  private constructor(there: Path, back: Path) {
    this.path = there
    this.other = back
    this.along = TYPE.length + TRAM.end
    this.pose = this.before = this.stand(null, 0, 1)
    coverWithCircles(this.pose, TYPE, this.circles)
  }

  static on(line: readonly number[]): Tram | null {
    const pathOf = (points: readonly number[]): Path => {
      const path = new Path()
      for (let i = 0; i < points.length; i += 2)
        path.add({ x: points[i] ?? 0, y: points[i + 1] ?? 0, up: RAILS_UP, round: 2 })
      path.close()
      return path
    }
    const back: number[] = []
    for (let i = line.length - 2; i >= 0; i -= 2) back.push(line[i] ?? 0, line[i + 1] ?? 0)
    const there = pathOf(line)
    return there.end > SHORTEST ? new Tram(there, pathOf(back)) : null
  }

  get x(): number {
    return this.pose.x
  }
  get y(): number {
    return this.pose.y
  }
  get up(): number {
    return this.pose.up
  }

  /** `ring` is the bell: twice before it starts, and when somebody stands on the rails. */
  step(seconds: number, { movers }: Street, ring: (from: Mover) => void): void {
    this.before = this.pose
    this.rung += seconds
    const left = this.path.end - TRAM.end - this.along
    if (this.waiting > 0) {
      this.waiting -= seconds
      if (this.waiting <= 0) this.turnBack(left)
      if (this.waiting <= 0) ring(this)
      return
    }
    const look = Math.min(DRIVING.look[1], 8 + this.speed * 3)
    let push = TYPE.pull * (1 - (this.speed / TYPE.speed) ** 4)
    push = Math.min(push, follow(TYPE, this.speed, left, 0, 0.2))
    const obstacle = lookAhead(this, movers, look, null)
    if (obstacle) {
      push = Math.min(push, follow(TYPE, this.speed, obstacle.gap - DRIVING.gap, obstacle.speed, 1))
      if (obstacle.gap < 14 && this.rung > 5) {
        ring(this)
        this.rung = 0
      }
    }
    push = Math.max(-DRIVING.hardest / 2, push)
    this.braking = push < -0.3
    this.speed = Math.max(0, this.speed + push * seconds)
    const moved = this.speed * seconds
    this.along += moved
    this.pose = this.stand(this.before, moved, seconds)
    this.vx = Math.sin(this.pose.heading) * this.speed
    this.vy = Math.cos(this.pose.heading) * this.speed
    coverWithCircles(this.pose, TYPE, this.circles)
    if (left < 0.6 && this.speed < 0.08) {
      this.speed = 0
      this.waiting = TRAM.wait
    }
  }

  /** The driver walks to the other cab. */
  private turnBack(left: number): void {
    if (left > 1) return
    const { path, other } = this
    this.along = path.end - (this.along - TYPE.length)
    ;[this.path, this.other] = [other, path]
    this.pose = this.before = this.stand(null, 0, 1)
  }

  private stand(before: Pose | null, moved: number, seconds: number): Pose {
    return poseOn(this.path, TYPE, this.along, [0, 0], before, seconds, moved)
  }
}
