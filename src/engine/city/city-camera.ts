import { CAMERA, VIEW } from '@/config/city.ts'

/** The camera looks at a point on the ground from a distance, like a kite on a string. */
export interface CityPose {
  /** World metres of the point it looks at. */
  readonly x: number
  readonly y: number
  readonly distance: number
  /** Where it looks, in radians clockwise from north. */
  readonly heading: number
  /** Angle above the ground, from almost flat to straight down. */
  readonly pitch: number
}

interface Flight {
  readonly from: CityPose
  readonly to: CityPose
  readonly seconds: number
  passed: number
}

const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value))
/** The shorter way around from one direction to another. */
export const turnBetween = (from: number, to: number): number => {
  const turn = (to - from) % (Math.PI * 2)
  return turn > Math.PI ? turn - Math.PI * 2 : turn < -Math.PI ? turn + Math.PI * 2 : turn
}
const ease = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10)

/** Movement of the free camera. Only numbers, so it can be tested without a graphics card. */
export class CityCamera {
  /** Where the camera is now, on its way to `goal`. */
  pose: CityPose
  /** Size of the picture and its view angle from top to bottom. */
  width = 1
  height = 1
  angle = 1
  private goal: CityPose
  private flight: Flight | null = null

  constructor(pose: CityPose) {
    this.pose = pose
    this.goal = pose
  }

  /** The place that matters next. During a flight that is where it ends. */
  get destination(): CityPose {
    return this.flight?.to ?? this.goal
  }

  get flying(): boolean {
    return this.flight !== null
  }

  /** World position of the camera itself. `up` is its height. */
  get eye(): { x: number; y: number; up: number } {
    const { x, y, distance, heading, pitch } = this.pose
    const flat = Math.cos(pitch) * distance
    return {
      x: x - Math.sin(heading) * flat,
      y: y - Math.cos(heading) * flat,
      up: Math.sin(pitch) * distance,
    }
  }

  jumpTo(pose: CityPose): void {
    this.flight = null
    this.pose = this.goal = pose
  }

  flyTo(to: CityPose, seconds: number = CAMERA.flySeconds): void {
    const { pose: from } = this
    // Always turn the short way.
    const heading = from.heading + turnBetween(from.heading, to.heading)
    this.flight = { from, to: { ...to, heading }, seconds, passed: 0 }
  }

  /** Moves the city with the hand: a drag of `dx` and `dy` pixels. */
  drag(dx: number, dy: number): void {
    const { distance, pitch } = this.goal
    const metres = (2 * distance * Math.tan(this.angle / 2)) / this.height
    // A flat view shows much more ground in every pixel, but nobody wants to be thrown across the city.
    this.slide(-dx * metres, (dy * metres) / Math.max(0.35, Math.sin(pitch)))
  }

  /** Moves to the right and forward, in metres. */
  slide(right: number, forward: number): void {
    const { heading } = this.goal
    const [s, c] = [Math.sin(heading), Math.cos(heading)]
    this.change({
      x: this.goal.x + c * right + s * forward,
      y: this.goal.y - s * right + c * forward,
    })
  }

  turn(right: number, up: number): void {
    this.change({ heading: this.goal.heading + right, pitch: this.goal.pitch + up })
  }

  /** Makes the distance `factor` times as long. The ground under the given pixel stays where it is. */
  zoom(factor: number, pixelX = this.width / 2, pixelY = this.height / 2): void {
    const distance = clamp(this.goal.distance * factor, CAMERA.closest, CAMERA.farthest)
    const share = 1 - distance / this.goal.distance
    const under = this.groundAt(pixelX, pixelY)
    this.change({
      distance,
      x: this.goal.x + (under.x - this.goal.x) * share,
      y: this.goal.y + (under.y - this.goal.y) * share,
    })
  }

  faceNorth(): void {
    this.flyTo({ ...this.pose, heading: 0 }, 0.8)
  }

  /** The point on the ground behind a pixel, but never very far away, because the horizon is endless. */
  groundAt(pixelX: number, pixelY: number): { x: number; y: number } {
    const { x, y, distance, heading, pitch } = this.pose
    const tan = Math.tan(this.angle / 2)
    const right = ((pixelX / this.width) * 2 - 1) * tan * (this.width / this.height)
    const above = (1 - (pixelY / this.height) * 2) * tan
    const forward = Math.cos(pitch) + above * Math.sin(pitch)
    const down = Math.sin(pitch) - above * Math.cos(pitch)
    const reach = distance * 3
    const length = down > 0.001 ? Math.min(reach, (Math.sin(pitch) * distance) / down) : reach
    const [along, aside] = [length * forward - Math.cos(pitch) * distance, length * right]
    const [s, c] = [Math.sin(heading), Math.cos(heading)]
    return { x: x + s * along + c * aside, y: y + c * along - s * aside }
  }

  update(seconds: number): void {
    if (this.flight) {
      this.fly(this.flight, seconds)
      return
    }
    const share = 1 - Math.exp(-CAMERA.follow * seconds)
    const { pose, goal } = this
    const to = (a: number, b: number): number => a + (b - a) * share
    this.pose = {
      x: to(pose.x, goal.x),
      y: to(pose.y, goal.y),
      distance: to(pose.distance, goal.distance),
      heading: to(pose.heading, goal.heading),
      pitch: to(pose.pitch, goal.pitch),
    }
  }

  private fly(flight: Flight, seconds: number): void {
    flight.passed += seconds
    const { from, to } = flight
    const t = ease(clamp(flight.passed / flight.seconds, 0, 1))
    const way = Math.hypot(to.x - from.x, to.y - from.y)
    // A long flight climbs in the middle, so you see where you are going.
    const climb = Math.sin(Math.PI * t) * Math.min(1, way / 900) * Math.min(3800, way * 0.42)
    const to01 = (a: number, b: number): number => a + (b - a) * t
    const lift = Math.sin(Math.PI * t) * Math.min(1, way / 3000) * 0.5
    this.pose = this.goal = {
      x: to01(from.x, to.x),
      y: to01(from.y, to.y),
      // Distances are felt as "twice as far", not as "so many metres".
      distance: Math.exp(to01(Math.log(from.distance), Math.log(to.distance))) + climb,
      heading: to01(from.heading, to.heading),
      pitch: clamp(to01(from.pitch, to.pitch) + lift, CAMERA.lowest, CAMERA.highest),
    }
    if (flight.passed >= flight.seconds) {
      this.pose = this.goal = to
      this.flight = null
    }
  }

  private change(part: Partial<CityPose>): void {
    this.flight = null
    const next = { ...this.goal, ...part }
    this.goal = {
      ...next,
      distance: clamp(next.distance, CAMERA.closest, CAMERA.farthest),
      pitch: clamp(next.pitch, CAMERA.lowest, CAMERA.highest),
    }
  }
}

/** How a starting place is shown. Headings in files are in degrees. */
export const viewOf = (x: number, y: number, headingDegrees: number): CityPose => ({
  x,
  y,
  heading: (headingDegrees * Math.PI) / 180,
  ...VIEW.place,
})
