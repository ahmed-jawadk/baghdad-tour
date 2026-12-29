import {
  DRIVING,
  TRAFFIC,
  VEHICLE_TYPES,
  type VehicleKind,
  type VehicleType,
} from '@/config/traffic.ts'
import { Path, type Corner, type PathSpot } from './path.ts'
import { coverWithCircles, frontAxle, poseOn, type Pose } from './pose.ts'
import { lightAt, mayEnter, release, type Rider } from './right-of-way.ts'
import type { Crosser, Crossing, RoadNode } from './road-net.ts'
import {
  chooseNext,
  favouriteLane,
  laneLine,
  lanesOf,
  startOf,
  type LanePoint,
  type Leg,
} from './route.ts'
import { isFree, lookAhead, type Looker, type Mover, type Obstacle } from './senses.ts'

/** What all drivers share in one step. */
export interface Street {
  readonly movers: readonly Mover[]
  readonly rider: Rider | null
  /** Seconds since the start, for the traffic lights. */
  readonly seconds: number
  readonly random: () => number
  /** Somebody uses the horn. */
  readonly horn: (from: Vehicle) => void
}

/** One part of the way: a link, where it lies on the path, and how far aside the vehicle may drive there. */
export interface Stretch {
  readonly leg: Leg
  readonly from: number
  readonly least: number
  readonly most: number
}

/** A traffic light on the way, with the place where we stop for it. */
interface LightAhead {
  readonly at: number
  readonly crossing: number
  readonly phase: 0 | 1
  /** Decided once, when it turns amber: too close to stop. Somebody who thinks again and again ends up on the junction. */
  tooLate: boolean | null
}

const between = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value))

/** The braking part of the "intelligent driver model": gentle from far away and firm close by. */
export function follow(
  type: VehicleType,
  speed: number,
  gap: number,
  other: number,
  seconds: number,
): number {
  const wanted =
    0.3 + speed * seconds + (speed * (speed - other)) / (2 * Math.sqrt(type.pull * type.brake))
  return type.pull * (1 - (Math.max(0, wanted) / Math.max(0.15, gap)) ** 2)
}

/** Used again for every question about a place, so nothing has to be thrown away. */
const spot: PathSpot = { x: 0, y: 0, up: 0, dirX: 0, dirY: 1 }

/** Radians. Less than this is the same street that goes on. */
const STRAIGHT_ON = 0.27
const TURNS_BACK = 2.6
/** A shorter link is only the middle of a junction. Its own line would send the driver in a zigzag. */
const TINY = 4
/** Metres at both ends of a lane without points of its own, so that a curve into it has room. */
const CLEAR_ENDS = 4
/** Corners of a street itself, which are not junctions. */
const BEND = 3.5

/** The end of a lane: the place, the direction of travel there, and how many metres of it may be cut off. */
type LaneEnd = readonly [
  { readonly x: number; readonly y: number },
  dirX: number,
  dirY: number,
  room: number,
]

/** How much to cut off two lanes, so that the line between them turns as little as possible. */
function gentlest(
  [last, ax, ay, before]: LaneEnd,
  [first, bx, by, after]: LaneEnd,
): readonly [number, number] {
  let [best, sharpest] = [[0, 0] as readonly [number, number], Infinity]
  for (const cut of [0, 1.5, 3, 5, 8, 12]) {
    const [back, on] = [Math.min(cut, before), Math.min(cut, after)]
    const x = first.x + bx * on - last.x + ax * back
    const y = first.y + by * on - last.y + ay * back
    const turn = (dirX: number, dirY: number): number =>
      Math.abs(Math.atan2(dirX * y - dirY * x, dirX * x + dirY * y))
    const sharp = Math.max(turn(ax, ay), turn(bx, by))
    if (sharp < sharpest - 0.05) [best, sharpest] = [[back, on], sharp]
  }
  return best
}

function clearEnds(line: readonly LanePoint[]): readonly LanePoint[] {
  const ends = [line[0], line.at(-1)]
  return line.filter(
    (point, i) =>
      i === 0 ||
      i === line.length - 1 ||
      ends.every((end) => end && Math.hypot(end[0] - point[0], end[1] - point[1]) > CLEAR_ENDS),
  )
}

/** One driver with their vehicle. It decides in every step how fast and where on the street to drive. */
export class Vehicle implements Mover, Looker, Crosser {
  readonly you = false
  readonly type: VehicleType
  readonly path = new Path()
  readonly crossings: Crossing[] = []
  readonly circles: number[] = []
  readonly half: number
  readonly reach: number
  /** Everybody drives a little differently. */
  private readonly temper: number
  readonly taste: number
  along: number
  speed: number
  shift = 0
  goal = 0
  held = false
  waited = 0
  braking = false
  /** Seconds since it appeared, and seconds that it hasn't moved. */
  age = 0
  still = 0
  /** Seconds since it began to disappear, or 0. */
  leaving = 0
  pose: Pose
  before: Pose
  vx = 0
  vy = 0
  private bored = 0
  /** Seconds that the brake light stays on. */
  private lamp = 0
  private quiet = 0
  private ended = false
  /** Who stands in our way now. */
  facing: Mover | null = null
  private readonly stretches: Stretch[] = []
  private readonly lights: LightAhead[] = []
  /** Legs before tiny links, whose junctions belong to the next curve. */
  private readonly passed: Leg[] = []
  readonly kind: VehicleKind
  /** Decides who gives in when two drivers wait for each other. */
  readonly number: number

  constructor(kind: VehicleKind, number: number, leg: Leg, share: number, random: () => number) {
    this.kind = kind
    this.number = number
    this.type = VEHICLE_TYPES[kind]
    this.half = this.type.width / 2
    this.reach = this.type.length / 2
    this.temper = 0.82 + random() * 0.32
    this.taste = random()
    this.drive(leg)
    this.along = Math.max(this.type.length, share * leg.link.length)
    this.extend(this.along + DRIVING.look[1], random)
    this.speed = this.wish * 0.75
    this.pose = this.before = this.stand(null, 0, 1)
    coverWithCircles(this.pose, this.type, this.circles)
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

  /** True at the end of the known streets. */
  get finished(): boolean {
    return this.ended && this.path.end - this.along < 1 && this.speed < 0.2
  }

  step(seconds: number, street: Street): void {
    this.before = this.pose
    this.age += seconds
    const { type, path } = this
    this.extend(this.along + DRIVING.look[1] + 12, street.random)
    const stopping = this.speed ** 2 / (2 * type.brake)
    const look = between(6 + this.speed * 1.7 + stopping, ...DRIVING.look)

    const allowed = path.allowed(this.along, this.along + look, type.brake * 0.6)
    const wish = Math.min(this.wish, allowed)
    let push =
      this.speed > wish
        ? Math.max(-type.brake, (wish - this.speed) * 2.5)
        : type.pull * (1 - (this.speed / Math.max(0.2, wish)) ** 4)

    const obstacle = lookAhead(this, street.movers, look, this.givenUp())
    this.facing = obstacle?.mover ?? null
    if (obstacle) {
      const space = obstacle.mover.you && obstacle.speed > -1 ? DRIVING.behindYou : DRIVING.gap
      push = Math.min(
        push,
        follow(type, this.speed, obstacle.gap - space, obstacle.speed, DRIVING.headway),
      )
    }
    const line = this.stopLine(street, stopping)
    if (line < Infinity) push = Math.min(push, follow(type, this.speed, line, 0, 0.25))
    if (this.ended)
      push = Math.min(push, follow(type, this.speed, path.end - this.along - 0.4, 0, 0.25))

    this.changeSide(obstacle, street, seconds)
    this.complain(obstacle, street, seconds)

    push = between(push, -DRIVING.hardest, type.pull)
    this.lamp = push < -0.7 || this.speed < 0.15 ? DRIVING.brakeLight : this.lamp - seconds
    this.braking = this.lamp > 0
    this.speed = Math.max(0, this.speed + push * seconds)
    if (this.speed < 0.02 && push <= 0) this.speed = 0
    this.still = this.speed < 0.1 ? this.still + seconds : 0
    const moved = this.speed * seconds
    this.along += this.alongPath(moved)
    this.pose = this.stand(this.before, moved, seconds)
    this.vx = Math.sin(this.pose.heading) * this.speed
    this.vy = Math.cos(this.pose.heading) * this.speed
    coverWithCircles(this.pose, type, this.circles)
    this.tidyUp()
  }

  /** Leaves the city, so nobody waits for it any more. */
  leave(): void {
    for (const crossing of this.crossings) release(this, crossing)
    this.crossings.length = 0
  }

  private get wish(): number {
    const { life, side } = this.stretch.leg.link
    return Math.min(this.type.speed, life.speed * (side ? 0.75 : 1)) * this.temper
  }

  /** Where it is now. */
  get stretch(): Stretch {
    let found = this.stretches[0] as Stretch
    for (const stretch of this.stretches) if (stretch.from <= this.along) found = stretch
    return found
  }

  private stand(before: Pose | null, moved: number, seconds: number): Pose {
    return poseOn(this.path, this.type, this.along, this.shift, before, seconds, moved)
  }

  /** In a bend, the way of the wheels is longer or shorter than the line. The vehicle keeps its speed. */
  private alongPath(moved: number): number {
    if (moved === 0) return 0
    const [ax, ay] = frontAxle(this.path, this.type, this.along, this.shift)
    const [bx, by] = frontAxle(this.path, this.type, this.along + moved, this.shift)
    return moved * between(moved / Math.max(1e-6, Math.hypot(bx - ax, by - ay)), 0.35, 1.8)
  }

  /** Metres to the next line where it has to stop, or Infinity. */
  private stopLine(street: Street, stopping: number): number {
    let line = Infinity
    this.held = false
    for (const ahead of this.lights) {
      const away = ahead.at - this.along
      if (away < -0.6) continue
      const light = lightAt(ahead.crossing, ahead.phase, street.seconds)
      if (light === 'green') ahead.tooLate = null
      else ahead.tooLate ??= light === 'amber' && away < stopping
      if (light === 'green' || (ahead.tooLate && away < Math.max(4, stopping))) continue
      line = Math.min(line, away)
      if (away < stopping + 6) this.held = true
    }
    const next = this.crossings.find(({ node }) => !node.holders.has(this))
    if (next) {
      const away = next.enter - this.along
      if (away > -0.5 && away < line && away < stopping + this.speed * 0.6 + 2.5) {
        const free = this.enterAll(next, street)
        if (!free) line = Math.min(line, away)
        if (!free && this.speed < 0.6) this.waited += TRAFFIC.step
      }
    }
    if (this.speed > 1.5) this.waited = 0
    return line
  }

  /**
   * Many crossings of the map are several junctions with only a few metres between them. Whoever stops there blocks both,
   * so a driver enters the first one only when the next ones are free too.
   */
  private enterAll(first: Crossing, street: Street): boolean {
    const chain = [first]
    for (const next of this.crossings.slice(this.crossings.indexOf(first) + 1)) {
      const last = chain.at(-1) as Crossing
      if (next.enter - last.leave > this.type.length + 1.5 || chain.length > 3) break
      chain.push(next)
    }
    const got: Crossing[] = []
    for (const crossing of chain) {
      if (mayEnter(this, crossing, street.rider)) got.push(crossing)
      else break
    }
    if (got.length === chain.length && this.hasRoomBehind(chain.at(-1) as Crossing, street))
      return true
    for (const { node } of got) node.holders.delete(this)
    return false
  }

  /** Nobody stops in the middle of a junction. */
  private hasRoomBehind({ leave }: Crossing, { movers }: Street): boolean {
    if (this.waited > DRIVING.patience[1]) return true
    for (const end of [0.5, this.type.length + 1]) {
      this.path.at(leave + end, spot)
      for (const mover of movers) {
        if (mover === this || Math.hypot(mover.vx, mover.vy) > 1) continue
        if (Math.hypot(mover.x - spot.x, mover.y - spot.y) > mover.reach + 3) continue
        for (let c = 0; c < mover.circles.length; c += 2)
          if (
            Math.hypot((mover.circles[c] ?? 0) - spot.x, (mover.circles[c + 1] ?? 0) - spot.y) <
            this.half + mover.half
          )
            return false
      }
    }
    return true
  }

  /** Drives around something slow, and comes back to its lane later. */
  private changeSide(obstacle: Obstacle | null, street: Street, seconds: number): void {
    const { least, most } = this.stretch
    const slow = obstacle && obstacle.speed < this.wish * 0.65 && obstacle.speed > -0.5
    if (slow && obstacle.gap < 24 && !this.held) {
      const room = this.half + obstacle.mover.half + DRIVING.beside + 0.12
      const sides = [obstacle.side - room, obstacle.side + room].filter(
        (s) => s >= least && s <= most,
      )
      const free = sides.find((side) =>
        isFree(this, street.movers, side, obstacle.gap + this.type.length + 8, obstacle.mover),
      )
      if (free !== undefined) this.goal = free
      this.bored = 0
    } else if (this.goal !== 0 && !obstacle) {
      this.bored += seconds
      if (this.bored > 1.6 && isFree(this, street.movers, 0, 9, this)) this.goal = 0
    }
    this.goal = between(this.goal, Math.min(0, least), Math.max(0, most))
    // Back to the lane in time for the next bend. The further away from it, the earlier.
    const ahead = this.along + 6 + Math.abs(this.shift) * Math.max(4, this.speed)
    const behind = this.along - this.type.nose - this.type.wheelbase
    const room = this.path.tightest(behind, ahead) * DRIVING.asideInBend
    this.goal = between(this.goal, -room, room)
    // Nobody slides sideways while standing.
    const most1 = Math.min(DRIVING.sideways, this.speed * 0.3) * seconds
    this.shift += between(this.goal - this.shift, -most1, most1)
  }

  private complain(obstacle: Obstacle | null, street: Street, seconds: number): void {
    this.quiet += seconds
    const waits =
      obstacle?.mover.you && this.speed < 0.5 && !this.held && this.still > DRIVING.hornAfter
    if (!waits || this.quiet < DRIVING.hornPause || this.kind === 'handcart') return
    this.quiet = 0
    street.horn(this)
  }

  /**
   * When two drivers wait for each other, the one with the lower number goes first after a while. And nobody waits
   * forever for somebody who stands across the way. Behind somebody in the same lane, patience never ends.
   */
  private givenUp(): Mover | null {
    const { facing } = this
    if (!(facing instanceof Vehicle) || this.still < 3) return null
    if (facing.facing === this && this.number < facing.number) return facing
    const across = Math.cos(facing.pose.heading - this.pose.heading) < 0.94
    return across && this.still > DRIVING.patience[1] ? facing : null
  }

  private tidyUp(): void {
    const tail = this.along - this.type.length
    for (;;) {
      const [first] = this.crossings
      if (!first || tail < first.leave) break
      release(this, first)
      this.crossings.shift()
    }
    while (this.lights[0] && this.lights[0].at < this.along - 1) this.lights.shift()
    while (this.stretches[1] && this.stretches[1].from < tail) this.stretches.shift()
    this.path.forget(tail - 4)
  }

  private extend(until: number, random: () => number): void {
    while (!this.ended && this.path.end < until) {
      const last = this.stretches.at(-1)
      const next = last && chooseNext(last.leg, this.kind, random)
      if (next) this.drive(next)
      else {
        this.path.close()
        this.ended = true
      }
    }
  }

  /** Adds one more link to the way. */
  private drive(leg: Leg): void {
    const offset = favouriteLane(leg.link, this.kind, this.taste)
    const [least, most] = lanesOf(leg.link, this.kind)
    const previous = this.stretches.at(-1)
    if (previous && leg.link.length < TINY && previous.leg.link !== leg.link) {
      this.passed.push(previous.leg)
      const { least, most } = previous
      this.stretches.push({ leg, from: Math.max(previous.from, this.path.end), least, most })
      return
    }
    const line = clearEnds(laneLine(leg, offset)).map(([x, y, up]) => ({ x, y, up, round: BEND }))
    let from = 0
    if (previous) from = this.join(previous, leg, line, most - offset)
    else line.forEach((corner) => this.path.add(corner))
    this.stretches.push({ leg, from, least: least - offset, most: most - offset })
  }

  /** Connects two lanes with a curve and remembers where the junction is. Returns where the new link begins. */
  private join(
    previous: Stretch,
    leg: Leg,
    [first, ...rest]: readonly Corner[],
    most: number,
  ): number {
    const { path, type } = this
    const { tail } = path
    const [second] = rest
    if (!tail || !first || !second) return path.end
    const { before, last } = tail
    const [inX, inY] = [last.x - before.x, last.y - before.y]
    const [outX, outY] = [second.x - first.x, second.y - first.y]
    const [come, go] = [Math.hypot(inX, inY) || 1, Math.hypot(outX, outY) || 1]
    const [ax, ay, bx, by] = [inX / come, inY / come, outX / go, outY / go]
    const angle = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by))
    const aside = Math.hypot(first.x - last.x, first.y - last.y)
    const up = (last.up + first.up) / 2

    let [start, stop] = [0, 0]
    const begin = (at: number): void => void (start = at)
    const end = (_: number, at: number): void => void (stop = at)
    const both = (at: number, until: number): void => void ([start, stop] = [at, until])
    const pair = (one: Corner, two: Corner): void => {
      path.replaceLast({ ...one, onCurve: begin })
      path.add({ ...two, onCurve: end })
    }
    if (angle > TURNS_BACK) {
      // Turns around in one go, so it swings out to both edges of the street first.
      const wide = Math.max(0, Math.min(previous.most, most))
      const round = aside / 2 + wide
      const swing = Math.min(5, come * 0.6, go * 0.4)
      path.replaceLast({ ...last, x: last.x - ax * swing, y: last.y - ay * swing, round: BEND })
      path.add({ x: last.x + ay * wide, y: last.y - ax * wide, up: last.up, round, onCurve: begin })
      path.add({
        x: first.x + by * wide,
        y: first.y - bx * wide,
        up: first.up,
        round,
        onCurve: end,
      })
      path.add({ ...first, x: first.x + bx * swing, y: first.y + by * swing, round: BEND })
    } else if (angle < STRAIGHT_ON) {
      if (aside < 0.15) path.replaceLast({ ...first, up, onCurve: both })
      else {
        // The next lane lies a little beside this one, so change over a few metres.
        const [pull, push] = [Math.min(7, come * 0.6), Math.min(7, go * 0.4)]
        pair(
          { x: last.x - ax * pull, y: last.y - ay * pull, up: last.up, round: BEND },
          { x: first.x + bx * push, y: first.y + by * push, up: first.up, round: BEND },
        )
      }
    } else {
      // Drive on until the two lanes meet, and turn there.
      const turn = ax * by - ay * bx
      const [dx, dy] = [first.x - last.x, first.y - last.y]
      const ahead = (dx * by - dy * bx) / turn
      const behind = (dx * ay - dy * ax) / turn
      const [x, y] = [last.x + ax * ahead, last.y + ay * ahead]
      const possible = ahead > -come * 0.8 && ahead < 16 && behind > -16 && behind < go * 0.8
      if (possible) path.replaceLast({ x, y, up, round: type.turn, onCurve: both })
      else {
        const [back, on] = gentlest([last, ax, ay, come * 0.8], [first, bx, by, go * 0.8])
        pair(
          { x: last.x - ax * back, y: last.y - ay * back, up: last.up, round: type.turn },
          { x: first.x + bx * on, y: first.y + by * on, up: first.up, round: type.turn },
        )
      }
    }
    rest.forEach((corner) => path.add(corner))
    const legs = [...this.passed, previous.leg, leg]
    this.passed.length = 0
    let enter = Infinity
    legs.slice(1).forEach((after, i) => {
      enter = Math.min(enter, this.meetOthers(legs[i] as Leg, after, start, stop))
    })
    for (const before of legs.slice(0, -1))
      this.watchLights({ ...previous, leg: before }, stop, enter)
    return stop
  }

  /** At a junction with other streets, somebody has to wait. Returns where. */
  private meetOthers(before: Leg, after: Leg, start: number, stop: number): number {
    const node = startOf(after)
    const others = node.links.filter((link) => link !== before.link && link !== after.link)
    // Turning around at the end of a street needs all of its width, so only one at a time.
    if (others.length === 0 && before.link !== after.link) return start
    const middle = (start + stop) / 2
    const widest = others.reduce((most, { half }) => Math.max(most, half), 0) + 0.4
    const [enter, leave] = [Math.min(start, middle - widest), Math.max(stop, middle + widest)]
    this.crossings.push(new Way(this.path, node, before, enter, leave))
    node.coming.add(this)
    return enter
  }

  private watchLights({ leg, from }: Stretch, stop: number, enter: number): void {
    for (const { x, y, back, crossing, phase } of leg.link.signals) {
      if (back !== leg.back) continue
      const at = Math.min(this.path.nearest(x, y, from, stop) - 1, enter - 0.4)
      this.lights.push({ at, crossing, phase, tooLate: null })
    }
  }
}

/** Its line is worked out when somebody asks for it, because the path behind the junction must be known first. */
class Way implements Crossing {
  readonly from: Leg['link']
  readonly back: boolean
  private points: readonly number[] | null = null
  private readonly path: Path
  readonly node: RoadNode
  readonly enter: number
  readonly leave: number

  constructor(path: Path, node: RoadNode, { link, back }: Leg, enter: number, leave: number) {
    this.path = path
    this.node = node
    this.from = link
    this.back = back
    this.enter = enter
    this.leave = leave
  }

  get line(): readonly number[] {
    if (this.points) return this.points
    const line = this.path.line(this.enter, this.leave, 1.2)
    if (this.path.end >= this.leave) this.points = line
    return line
  }
}
