import type { Quality } from '@/config/city.ts'
import {
  SHOPS_ARE_BUSY,
  TRAFFIC,
  VEHICLE_TYPES,
  type VehicleKind,
  type VehicleType,
} from '@/config/traffic.ts'
import { seededRandom } from '@/shared/random.ts'
import type { TrafficSignal } from '@/shared/world.ts'
import type { Touch } from '@/engine/ride/terrain.ts'
import { lightAt, type Light } from './right-of-way.ts'
import type { RoadLinks } from './road-links.ts'
import { RoadNet, type Link } from './road-net.ts'
import { fits } from './route.ts'
import type { Mover } from './senses.ts'
import { joinTracks, Tram } from './tram.ts'
import type { Pose } from './pose.ts'
import { Vehicle, type Street } from './vehicle.ts'

/** You, on your motorcycle. */
export interface You {
  readonly x: number
  readonly y: number
  readonly up: number
  readonly heading: number
  readonly speed: number
}

/** From where the traffic is seen. */
export interface TrafficView {
  /** The place that you look at. */
  readonly x: number
  readonly y: number
  /** Metres from the camera to that place. */
  readonly distance: number
  readonly eye: { readonly x: number; readonly y: number }
  readonly you: You | null
}

export interface TrafficNews {
  /** Somebody uses the horn, or the tram rings its bell. */
  readonly horn: (from: Vehicle) => void
  readonly bell: (from: Mover) => void
}

/** Something to draw: how it stands now and a moment ago. */
export interface Shown {
  readonly kind: VehicleKind
  readonly before: Pose
  readonly pose: Pose
  readonly braking: boolean
  /** Decides the colours. It never changes. */
  readonly number: number
  /** 0 when it has just appeared, and 1 soon after. */
  readonly grown: number
}

const between01 = (value: number): number => Math.max(0, Math.min(1, value))

/** Everybody else counts from 1. */
const TRAM_NUMBER = 0
/** Vehicles made in one picture: many when you arrive, and few while you ride. */
const AT_ONCE = { arriving: 14, driving: 2 } as const
/** Seconds after which somebody who can't get on disappears, when nobody is close. */
const STUCK = 30
const STUCK_AWAY = 55

/** The mover that stands for you. Its circles move with the motorcycle. */
class Yourself implements Mover {
  readonly you = true
  readonly half = 0.4
  readonly reach = 1
  readonly circles: number[] = []
  x = 0
  y = 0
  up = 0
  vx = 0
  vy = 0

  set({ x, y, up, heading, speed }: You): this {
    const [sin, cos] = [Math.sin(heading), Math.cos(heading)]
    Object.assign(this, { x, y, up, vx: sin * speed, vy: cos * speed })
    this.circles.length = 0
    this.circles.push(x + sin * 0.6, y + cos * 0.6, x, y, x - sin * 0.6, y - cos * 0.6)
    return this
  }
}

/** Everybody who drives through the streets around you, and ترام الرشيد. Only numbers: fleet.ts draws them. */
export class Traffic {
  readonly net: RoadNet
  readonly vehicles: Vehicle[] = []
  tram: Tram | null = null
  private readonly quality: Pick<Quality, 'vehicles' | 'busy'>
  private readonly news: TrafficNews
  private readonly signals: () => readonly TrafficSignal[]
  private readonly random: () => number
  private readonly yourself = new Yourself()
  private readonly movers: Mover[] = []
  private seconds = 0
  private rest = 0
  private count = 0
  private looked = -Infinity
  private known = -1
  /** Streets around you, each with how many vehicles belong there. */
  private around: { readonly link: Link; readonly share: number }[] = []
  private wanted = 0
  private center = { x: Infinity, y: Infinity }
  /** You have just arrived, so vehicles may appear everywhere. */
  private arriving = true

  constructor(options: {
    quality: Pick<Quality, 'vehicles' | 'busy'>
    signals: () => readonly TrafficSignal[]
    news: TrafficNews
    seed?: number
  }) {
    this.quality = options.quality
    this.signals = options.signals
    this.news = options.news
    this.random = seededRandom(options.seed ?? 7)
    this.net = new RoadNet(options.signals)
  }

  addTile(key: string, links: RoadLinks): void {
    this.net.add(key, links)
    if (links.tracks.length > 0) this.layTracks()
  }

  removeTile(key: string): void {
    this.net.remove(key)
    this.layTracks()
  }

  /** What the light at a signal shows now. */
  lightOf({ crossing, phase }: TrafficSignal): Light {
    return lightAt(crossing, phase, this.seconds)
  }

  get lights(): readonly TrafficSignal[] {
    return this.signals()
  }

  /** How far the picture is between the last two steps, from 0 to 1. */
  get share(): number {
    return Math.min(1, this.rest / TRAFFIC.step)
  }

  /** Everything to draw. */
  *shown(): Iterable<Shown> {
    for (const vehicle of this.vehicles) {
      const { kind, before, pose, braking, number, age, leaving } = vehicle
      const grown = between01(Math.min(age, TRAFFIC.appear - leaving) / TRAFFIC.appear)
      yield { kind, before, pose, braking, number, grown }
    }
    if (this.tram) {
      const { before, pose, braking } = this.tram
      yield { kind: 'tram', before, pose, braking, number: TRAM_NUMBER, grown: 1 }
    }
  }

  update(seconds: number, view: TrafficView): void {
    if (view.distance > TRAFFIC.highest) {
      this.clear()
      return
    }
    const reach = this.reachOf(view)
    const { x, y } = view
    if (Math.hypot(x - this.center.x, y - this.center.y) > reach * 0.6) this.arriving = true
    this.center = { x, y }
    this.lookAround(reach)
    this.removeFar(view, reach, seconds)
    this.fill(view, reach)

    this.rest = Math.min(this.rest + seconds, TRAFFIC.mostSteps * TRAFFIC.step)
    while (this.rest >= TRAFFIC.step) {
      this.rest -= TRAFFIC.step
      this.step(view.you)
    }
  }

  /** The deepest vehicle that a circle runs into. The same question as for walls, see terrain.ts. */
  touch(x: number, y: number, radius: number, low: number, high: number): Touch | null {
    let found: Touch | null = null
    const meet = (pose: Pose, type: VehicleType): void => {
      if (
        Math.abs(pose.x - x) > type.length + radius ||
        Math.abs(pose.y - y) > type.length + radius
      )
        return
      if (pose.up + type.height < low || pose.up > high) return
      const touch = touchBox(pose, type, x, y, radius)
      if (touch && (!found || touch.depth > found.depth)) found = touch
    }
    for (const { pose, type, age } of this.vehicles) if (age > TRAFFIC.appear) meet(pose, type)
    if (this.tram) meet(this.tram.pose, VEHICLE_TYPES.tram)
    return found
  }

  /** Takes away whoever stands where you are about to land. */
  makeRoom(x: number, y: number): void {
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const vehicle = this.vehicles[i] as Vehicle
      if (Math.hypot(vehicle.x - x, vehicle.y - y) > TRAFFIC.keepClear + vehicle.reach) continue
      vehicle.leave()
      this.vehicles.splice(i, 1)
    }
  }

  clear(): void {
    this.vehicles.forEach((vehicle) => vehicle.leave())
    this.vehicles.length = 0
    this.arriving = true
  }

  private step(you: You | null): void {
    this.seconds += TRAFFIC.step
    const { movers, random } = this
    movers.length = 0
    movers.push(...this.vehicles)
    if (this.tram) movers.push(this.tram)
    if (you) movers.push(this.yourself.set(you))
    const street: Street = {
      ...{ movers, random, seconds: this.seconds, horn: this.news.horn },
      rider: you ? this.yourself : null,
    }
    for (const vehicle of this.vehicles) vehicle.step(TRAFFIC.step, street)
    this.tram?.step(TRAFFIC.step, street, this.news.bell)
  }

  /** From high above you see more streets than on the ground. */
  private reachOf({ distance, you }: TrafficView): number {
    const { busy } = this.quality
    return you ? busy : Math.max(busy * 0.7, Math.min(busy * 1.3, 120 + distance * 0.9))
  }

  private lookAround(reach: number): void {
    const { net, center } = this
    if (net.version === this.known && this.seconds - this.looked < TRAFFIC.lookAround) return
    this.looked = this.seconds
    this.known = net.version
    this.around = net.links.flatMap((link) => {
      const [x, y] = link.middle
      if (Math.hypot(x - center.x, y - center.y) > reach + link.length / 2) return []
      const busy = link.kind === 'street' && link.shops ? SHOPS_ARE_BUSY : 1
      return [{ link, share: (link.length / 100) * link.life.density * busy * TRAFFIC.amount }]
    })
    this.wanted = this.around.reduce((sum, { share }) => sum + share, 0)
  }

  private removeFar({ eye }: TrafficView, reach: number, seconds: number): void {
    const { center, vehicles } = this
    for (let i = vehicles.length - 1; i >= 0; i--) {
      const vehicle = vehicles[i] as Vehicle
      const away = Math.hypot(vehicle.x - center.x, vehicle.y - center.y)
      const seen = Math.hypot(vehicle.x - eye.x, vehicle.y - eye.y) < STUCK_AWAY
      const lost = !seen && (vehicle.finished || vehicle.still > STUCK) && !vehicle.held
      if (vehicle.leaving === 0 && away <= reach * TRAFFIC.leaveAfter && !lost) continue
      vehicle.leaving += seconds
      if (vehicle.leaving < TRAFFIC.appear) continue
      vehicle.leave()
      vehicles.splice(i, 1)
    }
  }

  private fill(view: TrafficView, reach: number): void {
    const target = Math.min(this.quality.vehicles, Math.round(this.wanted))
    const tries = this.arriving ? AT_ONCE.arriving : AT_ONCE.driving
    for (let i = 0; i < tries && this.vehicles.length < target; i++) this.appear(view, reach)
    if (this.vehicles.length >= target * 0.92 && this.wanted > 0) this.arriving = false
  }

  /** One new vehicle on a street nearby. When there is no room, the next picture tries again. */
  private appear({ eye, you }: TrafficView, reach: number): void {
    const { random, center } = this
    let rest = random() * this.wanted
    const link = this.around.find(({ share }) => (rest -= share) <= 0)?.link
    const kind = link && chooseKind(link, random)
    if (!link || !kind) return
    const back = !link.oneway && random() < 0.5
    const vehicle = new Vehicle(kind, ++this.count, { link, back }, random(), random)
    const { x, y } = vehicle
    const free = this.vehicles.every(
      (other) => Math.hypot(other.x - x, other.y - y) > other.reach + vehicle.reach + 3,
    )
    const near = Math.hypot(x - eye.x, y - eye.y)
    const allowed = this.arriving || near > reach * TRAFFIC.appearFrom
    const clear = !you || Math.hypot(x - you.x, y - you.y) > TRAFFIC.keepClear + vehicle.reach
    if (free && allowed && clear && Math.hypot(x - center.x, y - center.y) < reach)
      this.vehicles.push(vehicle)
    else vehicle.leave()
  }

  private layTracks(): void {
    const line = joinTracks(this.net.tracks)
    if (!line) this.tram = null
    else this.tram ??= Tram.on(line)
  }
}

function chooseKind(link: Link, random: () => number): VehicleKind | null {
  const kinds = (Object.keys(link.life.shares) as VehicleKind[]).filter((kind) => fits(link, kind))
  const shareOf = (kind: VehicleKind): number => link.life.shares[kind] ?? 0
  let rest = random() * kinds.reduce((sum, kind) => sum + shareOf(kind), 0)
  return kinds.find((kind) => (rest -= shareOf(kind)) <= 0) ?? null
}

/** How deep a circle is inside a box on the street, and the shortest way out. */
export function touchBox(
  { x: px, y: py, heading }: Pose,
  { length, width, wheelbase, nose }: VehicleType,
  x: number,
  y: number,
  radius: number,
): Touch | null {
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)]
  // The middle of the box lies a little behind or in front of the middle between the wheels.
  const shift = wheelbase / 2 + nose - length / 2
  const [dx, dy] = [x - px - sin * shift, y - py - cos * shift]
  const [along, right] = [dx * sin + dy * cos, dx * cos - dy * sin]
  const [halfLength, halfWidth] = [length / 2, width / 2]
  const [nearAlong, nearRight] = [
    Math.max(-halfLength, Math.min(halfLength, along)),
    Math.max(-halfWidth, Math.min(halfWidth, right)),
  ]
  const away = Math.hypot(along - nearAlong, right - nearRight)
  if (away >= radius) return null
  const [endGap, sideGap] = [halfLength - Math.abs(along), halfWidth - Math.abs(right)]
  /** Out of the box: along it, to its right, and how far. */
  const way = (): readonly [along: number, right: number, depth: number] => {
    if (away > 1e-4) return [(along - nearAlong) / away, (right - nearRight) / away, radius - away]
    if (endGap < sideGap) return [Math.sign(along) || 1, 0, endGap + radius]
    return [0, Math.sign(right) || 1, sideGap + radius]
  }
  const [outAlong, outRight, depth] = way()
  return {
    normalX: outAlong * sin + outRight * cos,
    normalY: outAlong * cos - outRight * sin,
    depth,
  }
}
