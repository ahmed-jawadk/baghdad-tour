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

/** Works out how something with two axles stands on its path. `shift` moves it to the right of the line. */
export function poseOn(
  path: Path,
  type: VehicleType,
  along: number,
  shift: readonly [front: number, rear: number],
  before: Pose | null,
  seconds: number,
  moved: number,
): Pose {
  path.at(along - type.nose, front)
  path.at(along - type.nose - type.wheelbase, rear)
  const [fx, fy] = [front.x + front.dirY * shift[0], front.y - front.dirX * shift[0]]
  const [rx, ry] = [rear.x + rear.dirY * shift[1], rear.y - rear.dirX * shift[1]]
  const wanted = Math.atan2(fx - rx, fy - ry)
  const old = before?.heading ?? wanted
  const turn = Math.atan2(Math.sin(wanted - old), Math.cos(wanted - old))
  const pull = type.leans && before ? Math.atan((moved * turn) / (seconds * seconds * 9.81)) : 0
  const lean = before ? before.lean + (between(pull, -0.5, 0.5) - before.lean) * 0.2 : 0
  return {
    x: (fx + rx) / 2,
    y: (fy + ry) / 2,
    up: (front.up + rear.up) / 2,
    heading: old + turn,
    pitch: Math.atan((front.up - rear.up) / type.wheelbase),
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
