/** How a vehicle stands on its path: where it is, where it looks, and how much room it takes up. */
import type { VehicleType } from '@/config/traffic.ts'
import type { Path, PathSpot } from './path.ts'

const between = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value))

/** Where a vehicle is and how it stands there. Only numbers, so two states can be blended. */
export interface Pose {
  readonly x: number
  readonly y: number
  readonly up: number
  /** Clockwise from north. It keeps counting after a full circle, so blending never spins around. */
  readonly heading: number
  readonly pitch: number
  readonly lean: number
  /** Metres that the wheels have rolled. */
  readonly rolled: number
}

export const blendPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  up: a.up + (b.up - a.up) * t,
  heading: a.heading + (b.heading - a.heading) * t,
  pitch: a.pitch + (b.pitch - a.pitch) * t,
  lean: a.lean + (b.lean - a.lean) * t,
  rolled: a.rolled + (b.rolled - a.rolled) * t,
})

const front: PathSpot = { x: 0, y: 0, up: 0, dirX: 0, dirY: 1 }
const rear: PathSpot = { x: 0, y: 0, up: 0, dirX: 0, dirY: 1 }

/** Places before and after the axle that count for steering, as shares of the reach. */
const STEER = [-1, -0.5, 0, 0.5, 1] as const
/** Nobody turns the wheel in an instant: it takes about this share of the wheelbase. */
const STEER_REACH = 0.7

/**
 * Where the front axle is. `shift` moves it to the right of the line. It takes the middle of a short piece of the line,
 * so a kink on the map becomes a gentle bend.
 */
export function frontAxle(
  path: Path,
  type: VehicleType,
  along: number,
  shift: number,
): readonly [x: number, y: number] {
  const at = along - type.nose
  const reach = Math.max(0, Math.min(type.wheelbase * STEER_REACH, path.end - at))
  let [x, y] = [0, 0]
  for (const share of STEER) {
    path.at(at + share * reach, front)
    x += (front.x + front.dirY * shift) / STEER.length
    y += (front.y - front.dirX * shift) / STEER.length
  }
  path.at(at, front)
  return [x, y]
}

/**
 * Works out how something with two axles stands on its path. Only the front axle follows the path. The rear axle is
 * pulled along behind it, as on a real vehicle, so nothing can snap around or slide sideways.
 */
export function poseOn(
  path: Path,
  type: VehicleType,
  along: number,
  shift: number,
  before: Pose | null,
  seconds: number,
  moved: number,
): Pose {
  const [fx, fy] = frontAxle(path, type, along, shift)
  const frontUp = front.up
  path.at(along - type.nose - type.wheelbase, rear)
  const half = type.wheelbase / 2
  const [oldX, oldY] = before
    ? [before.x - Math.sin(before.heading) * half, before.y - Math.cos(before.heading) * half]
    : [rear.x + rear.dirY * shift, rear.y - rear.dirX * shift]
  const wanted = Math.atan2(fx - oldX, fy - oldY)
  const old = before?.heading ?? wanted
  const heading = old + Math.atan2(Math.sin(wanted - old), Math.cos(wanted - old))
  const pull =
    type.leans && before ? Math.atan((moved * (heading - old)) / (seconds * seconds * 9.81)) : 0
  const lean = before ? before.lean + (between(pull, -0.5, 0.5) - before.lean) * 0.12 : 0
  return {
    x: fx - Math.sin(heading) * half,
    y: fy - Math.cos(heading) * half,
    up: (frontUp + rear.up) / 2,
    heading,
    pitch: Math.atan((frontUp - rear.up) / type.wheelbase),
    lean,
    rolled: (before?.rolled ?? 0) + moved,
  }
}

/** Covers a long shape with circles. */
export function coverWithCircles(
  { x, y, heading }: Pose,
  { length, wheelbase, nose, width }: VehicleType,
  out: number[],
): void {
  const half = width / 2
  const count = Math.max(1, Math.round(length / width))
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)]
  const [first, last] = [wheelbase / 2 + nose - half, wheelbase / 2 + nose - length + half]
  out.length = 0
  for (let i = 0; i < count; i++) {
    const at = count === 1 ? (first + last) / 2 : first + ((last - first) * i) / (count - 1)
    out.push(x + sin * at, y + cos * at)
  }
}
