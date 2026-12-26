import { BIKE, GEARS, STEP } from '@/config/ride.ts'
import type { Footing, Terrain } from './terrain.ts'

/** What the rider does. Throttle and brake from 0 to 1, steering from −1 (left) to 1 (right). */
export interface Controls {
  readonly throttle: number
  readonly brake: number
  readonly steer: number
}

/** Everything that changes while riding. Only numbers, so two states can be blended. */
export interface BikeState {
  readonly x: number
  readonly y: number
  readonly up: number
  /** Clockwise from north. It keeps counting after a full circle, so blending never spins around. */
  readonly heading: number
  readonly speed: number
  /** Metres per second upwards. */
  readonly climb: number
  /** To the right is positive. */
  readonly lean: number
  readonly steer: number
  /** Nose up is positive. */
  readonly pitch: number
  /** How far the forks and springs are pressed together, from about −1 to 1. */
  readonly squat: number
  /** Metres that the wheels have rolled. */
  readonly rolled: number
  /** Engine speed, from 0 (idling) to 1. */
  readonly revs: number
  /** Throttle as the engine feels it, for the sound. */
  readonly load: number
}

export interface BikeNews {
  readonly gear: number
  readonly on: Footing['on']
  readonly flying: boolean
  /** Speed lost at once against a wall in this step, in metres per second. */
  readonly bump: number
}

const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value))
/** Moves a value towards its goal, always by the same share of the way in the same time. */
const follow = (value: number, goal: number, speed: number): number =>
  value + (goal - value) * (1 - Math.exp(-speed * STEP))

/**
 * One step of a soft spring that never swings back: the new speed of a value on its way to a goal that moves itself.
 * Unlike `follow`, it also starts softly. That is what makes a bump feel like springs and not like a jump.
 */
const settle = (value: number, speed: number, goal: number, goalSpeed: number): number =>
  speed + (BIKE.stiffness ** 2 * (goal - value) + 2 * BIKE.stiffness * (goalSpeed - speed)) * STEP

export const standing = (x: number, y: number, up: number, heading: number): BikeState => ({
  ...{ x, y, up, heading, speed: 0, climb: 0, lean: 0, steer: 0 },
  ...{ pitch: 0, squat: 0, rolled: 0, revs: 0, load: 0 },
})

/** A state between two steps, for pictures that fall between them. */
export function blend(a: BikeState, b: BikeState, share: number): BikeState {
  const out: Record<string, number> = {}
  for (const key of Object.keys(a) as (keyof BikeState)[])
    out[key] = a[key] + (b[key] - a[key]) * share
  return out as unknown as BikeState
}

/**
 * A light motorcycle. It is a simple model on purpose: a bike that leans into bends, needs time to stop and feels kerbs
 * and ramps, but doesn't fall over. A complete physics engine would be a bigger download and harder to tune.
 */
export class Motorcycle {
  state: BikeState
  news: BikeNews = { gear: 1, on: 'road', flying: false, bump: 0 }
  private readonly terrain: Terrain
  private stopped = 0
  private squatSpeed = 0
  private nodSpeed = 0

  constructor(terrain: Terrain, state: BikeState) {
    this.terrain = terrain
    this.state = state
  }

  /** One step of exactly STEP seconds. */
  step(controls: Controls): void {
    const before = this.state
    const under = this.terrain.footing(before.x, before.y, before.up)
    const soft = under.on === 'soft'
    const speed = this.nextSpeed(before, controls, soft)
    const steer = follow(before.steer, clamp(controls.steer, -1, 1), BIKE.steerFollow)

    // At walking speed the handlebar decides how tight a circle is. Faster, it is the grip of the tyres.
    const grip = BIKE.corner * (soft ? BIKE.soft.grip : 1)
    const curve = Math.min(1 / BIKE.tightest, grip / Math.max(0.1, speed * speed))
    const turn = this.news.flying ? 0 : speed * curve * steer
    let heading = before.heading + turn * STEP
    const lean = follow(before.lean, Math.atan((speed * turn) / BIKE.gravity), BIKE.leanFollow)

    let x = before.x + Math.sin(heading) * speed * STEP
    let y = before.y + Math.cos(heading) * speed * STEP
    const hit = this.pushOut(before, x, y, heading, speed)
    ;({ x, y, heading } = hit)

    const ground = this.standOn(before, x, y, heading, hit.speed)
    const push = (hit.speed - before.speed) / STEP
    // Braking presses the fork down, pulling away lifts it, and landing presses both.
    const pressed = clamp(-push / 9 + ground.landing * 0.35, -1.2, 1.2)
    this.squatSpeed += ((pressed - before.squat) * 260 - this.squatSpeed * 19) * STEP
    const gear = 1 + GEARS.findIndex((top) => Math.abs(hit.speed) < top - 0.01)
    const [from, to] = [GEARS[gear - 2] ?? 0, GEARS[gear - 1] ?? GEARS.at(-1) ?? 1]
    const revs =
      gear === 1 ? Math.abs(hit.speed) / to : 0.45 + (0.55 * (hit.speed - from)) / (to - from)

    this.nodSpeed = ground.flying
      ? this.nodSpeed * 0.96
      : settle(before.pitch, this.nodSpeed, ground.pitch, 0)
    this.state = {
      ...{ x, y, up: ground.up, heading, speed: hit.speed, climb: ground.climb, lean, steer },
      pitch: before.pitch + this.nodSpeed * STEP,
      squat: before.squat + this.squatSpeed * STEP,
      rolled: before.rolled + hit.speed * STEP,
      revs: follow(before.revs, clamp(Math.max(revs, controls.throttle * 0.18), 0, 1), 12),
      load: follow(before.load, controls.throttle, 9),
    }
    this.news = {
      gear: gear || GEARS.length,
      on: ground.on,
      flying: ground.flying,
      bump: Math.abs(speed - hit.speed),
    }
  }

  private nextSpeed(
    { speed, pitch }: BikeState,
    { throttle, brake }: Controls,
    soft: boolean,
  ): number {
    const flying = this.news.flying
    const drag = soft ? BIKE.soft.air : BIKE.air
    const rolling =
      BIKE.rolling + (soft ? BIKE.soft.drag : 0) + (throttle > 0 ? 0 : BIKE.engineBrake)
    const pull = flying ? 0 : throttle * Math.min(BIKE.pull, BIKE.power / Math.max(1, speed))
    const hill = flying ? 0 : -BIKE.gravity * Math.sin(pitch)
    // What holds the bike back can stop it but never push it backwards.
    const hold = (flying ? 0 : brake * BIKE.brake + rolling) + drag * speed * speed
    const pushed = speed + (pull + hill) * STEP
    const next = Math.sign(pushed) * Math.max(0, Math.abs(pushed) - hold * STEP)

    this.stopped = brake > 0 && speed <= 0.05 ? this.stopped + STEP : 0
    if (this.stopped > BIKE.reverseAfter || (speed < 0 && brake > 0))
      return follow(speed, -BIKE.reverse * brake, 5)
    // Feet on the ground: a standing bike doesn't roll down a ramp by itself.
    if (throttle === 0 && Math.abs(next) < 0.12) return 0
    return Math.max(next, -BIKE.reverse)
  }

  /** Keeps both ends of the bike out of walls and takes away the speed that went into them. */
  private pushOut(
    from: BikeState,
    x: number,
    y: number,
    heading: number,
    speed: number,
  ): { x: number; y: number; heading: number; speed: number } {
    const [low, high] = [from.up + 0.3, from.up + 1]
    // Twice, because pushing out of one wall of a corner can push into the other one.
    for (let round = 0; round < 2; round++)
      for (const end of [BIKE.reach, -BIKE.reach]) {
        const [s, c] = [Math.sin(heading), Math.cos(heading)]
        const touch = this.terrain.touch(
          ...[x + s * end, y + c * end, BIKE.halfWidth, low, high],
          ...([from.x, from.y] as const),
        )
        if (!touch) continue
        const { normalX, normalY, depth } = touch
        x += normalX * depth
        y += normalY * depth
        const into = -(s * normalX + c * normalY) * Math.sign(speed)
        if (into <= 0) continue
        // Along a wall you only lose a little. Straight into it, you stop.
        speed *= 1 - into * into
        const along = Math.sign(c * normalX - s * normalY) * Math.sign(speed || 1)
        if (end > 0) heading += along * Math.min(0.09, into * 0.16)
      }
    return { x, y, heading, speed }
  }

  private standOn(
    before: BikeState,
    x: number,
    y: number,
    heading: number,
    speed: number,
  ): {
    up: number
    climb: number
    pitch: number
    flying: boolean
    landing: number
    on: Footing['on']
  } {
    const half = BIKE.wheelbase / 2
    const [s, c] = [Math.sin(heading) * half, Math.cos(heading) * half]
    const front = this.terrain.footing(x + s, y + c, before.up)
    const back = this.terrain.footing(x - s, y - c, before.up)
    const ground = (front.height + back.height) / 2
    const slope = clamp((front.height - back.height) / BIKE.wheelbase, -0.45, 0.45)
    // Above the reach of the springs there is only gravity.
    if (before.up + before.climb * STEP > ground + BIKE.springs) {
      const climb = before.climb - BIKE.gravity * STEP
      const up = before.up + climb * STEP
      return { up, climb, pitch: before.pitch, flying: true, landing: 0, on: front.on }
    }
    // Half from the road and half from the bike, so an edge of a centimetre doesn't count as a steep slope.
    const steepness = (slope + Math.tan(before.pitch)) / 2
    const climb = settle(before.up, before.climb, ground, speed * steepness)
    return {
      // After a crash the ground can suddenly be much higher. Even then the bike rises, and never jumps.
      up: Math.max(before.up + climb * STEP, Math.min(ground - BIKE.sink, before.up + 0.05)),
      climb,
      pitch: Math.atan(slope),
      flying: false,
      landing: this.news.flying ? clamp(-before.climb, 0, 8) : 0,
      on: front.on,
    }
  }
}
