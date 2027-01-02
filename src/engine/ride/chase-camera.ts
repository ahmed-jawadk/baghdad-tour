import { Vector3, type PerspectiveCamera } from 'three/webgpu'
import { CHASE } from '@/config/ride.ts'
import { turnBetween } from '@/engine/city/city-camera.ts'
import type { BikeState } from './motorcycle.ts'
import type { Terrain } from './terrain.ts'

const between = ([a, b]: readonly [number, number], share: number): number => a + (b - a) * share
const ease = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10)

/** The share of the way to a goal that is covered in this time, the same at every frame rate. */
const share = (speed: number, seconds: number): number => 1 - Math.exp(-speed * seconds)

/**
 * Follows the motorcycle as if it rolled behind it on the same road: it tilts with ramps and bridges, but swallows
 * bumps and sudden stops, so the picture stays calm.
 */
export class ChaseCamera {
  private heading = 0
  private distance: number = CHASE.behind[0]
  /** Height of the road under the bike, without its bumps. */
  private base = 0
  /** Metres per second upwards, without bumps, and the slope of the road that follows from it. */
  private climb = 0
  private slope = 0
  /** From 0 standing still to 1 at full speed. It changes slowly, also when the bike stops at once. */
  private fast = 0
  /** How far a wall pushes the camera aside. */
  private asideX = 0
  private asideY = 0
  private yaw = 0
  private tilt = 0
  private untouched = Infinity
  private shake = 0
  private time = 0
  /** The way down from the sky. */
  private landing: { from: Vector3; look: Vector3; passed: number } | null = null
  private readonly eye = new Vector3()
  private readonly look = new Vector3()

  get landed(): boolean {
    return this.landing === null
  }

  /** The point in the middle of the picture. */
  get target(): Vector3 {
    return this.look
  }

  /**
   * Starts behind the bike. With `from`, the camera first flies there from where it is. With `facing`, in radians
   * clockwise from north, it looks that way until the bike rides off.
   */
  begin(
    state: BikeState,
    from: { eye: Vector3; look: Vector3 } | null,
    facing = state.heading,
  ): void {
    this.heading = state.heading
    this.distance = CHASE.behind[0]
    this.base = state.up
    this.yaw = turnBetween(state.heading, facing)
    this.tilt = this.yaw === 0 ? 0 : CHASE.asideTilt
    this.shake = this.climb = this.slope = 0
    this.fast = this.asideX = this.asideY = 0
    this.landing = from && { from: from.eye.clone(), look: from.look.clone(), passed: 0 }
  }

  /** Looks around, in pixels of mouse movement. It returns to the front by itself. */
  turn(dx: number, dy: number): void {
    this.untouched = 0
    this.yaw = Math.max(-Math.PI, Math.min(Math.PI, this.yaw + dx * CHASE.lookSpeed))
    this.tilt = Math.max(-0.35, Math.min(0.9, this.tilt + dy * CHASE.lookSpeed))
  }

  bump(strength: number): void {
    this.shake = Math.min(1, this.shake + strength)
  }

  update(state: BikeState, terrain: Terrain, camera: PerspectiveCamera, seconds: number): void {
    this.time += seconds
    this.untouched += seconds
    const wantedFast = Math.min(1, Math.abs(state.speed) / CHASE.fullSpeed)
    this.fast += (wantedFast - this.fast) * share(CHASE.speedFollow, seconds)
    const { fast } = this
    this.followRoad(state, seconds)
    if (this.untouched > CHASE.lookBackAfter && Math.abs(state.speed) > 1) {
      const back = Math.exp(-2.6 * seconds)
      this.yaw *= back
      this.tilt *= back
    }
    this.heading += (state.heading - this.heading) * share(CHASE.follow, seconds)

    const direction = this.heading + this.yaw
    const [s, c] = [Math.sin(direction), Math.cos(direction)]
    const above = between(CHASE.above, fast) + Math.sin(this.tilt) * 3.2
    const wanted = between(CHASE.behind, fast) * Math.cos(this.tilt * 0.8)
    // The road behind is lower on the way up and higher on the way down.
    const behind = (metres: number): number => this.base + above - this.slope * metres
    const free = this.freeDistance(state, terrain, s, c, wanted, behind(wanted))
    // In front of a wall quickly, but slowly back again.
    this.distance += (free - this.distance) * share(free < this.distance ? 14 : 1.8, seconds)
    let [x, y] = [state.x - s * this.distance, state.y - c * this.distance]
    this.stepAside(state, terrain, x, y, behind(this.distance), seconds)
    x += this.asideX
    y += this.asideY
    const floor = terrain.footing(x, y, behind(this.distance) - above).height + CHASE.lowest
    // Close to a wall the camera looks over the rider's shoulder from higher up.
    const higher = (1 - Math.min(1, this.distance / wanted)) * 0.9
    this.eye.set(x, Math.max(floor, behind(this.distance) + higher), -y)

    const ahead = CHASE.lookAhead * (1 - Math.min(1, Math.abs(this.yaw)))
    this.look.set(
      state.x + Math.sin(state.heading) * ahead,
      this.base + CHASE.lookUp + this.slope * ahead,
      -(state.y + Math.cos(state.heading) * ahead),
    )
    this.shake *= Math.exp(-6 * seconds)
    const rattle = this.shake * 0.09
    this.eye.y += Math.sin(this.time * 71) * rattle
    this.look.y += Math.sin(this.time * 53) * rattle

    this.land(seconds)
    camera.position.copy(this.eye)
    camera.lookAt(this.look)
    const upright = camera.aspect < 1
    const angle = between(upright ? CHASE.uprightAngle : CHASE.angle, fast * fast)
    const fov = (angle * 180) / Math.PI
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = this.landed ? fov : camera.fov + (fov - camera.fov) * Math.min(1, seconds * 3)
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
  }

  private land(seconds: number): void {
    const { landing } = this
    if (!landing) return
    landing.passed += seconds
    const t = ease(Math.min(1, landing.passed / CHASE.landing))
    // Falling in a curve: first down, then forward to the bike.
    const height = this.eye.y + (landing.from.y - this.eye.y) * (1 - t) ** 1.6
    this.eye.lerpVectors(landing.from, this.eye, t).setY(Math.max(this.eye.y, height))
    this.look.lerpVectors(landing.look, this.look, Math.min(1, t * 1.3))
    if (landing.passed >= CHASE.landing) this.landing = null
  }

  /** Learns the height and slope of the road from the bike, and leaves out everything that is only a bump. */
  private followRoad({ up, climb, speed }: BikeState, seconds: number): void {
    this.climb += (climb - this.climb) * share(CHASE.slopeFollow, seconds)
    const slope = (this.climb / Math.max(4, Math.abs(speed))) * CHASE.tiltShare
    this.slope += (Math.max(-0.25, Math.min(0.25, slope)) - this.slope) * share(4, seconds)
    // Moving along with the climb first, so the camera doesn't lag behind on a long ramp.
    this.base += this.climb * seconds
    this.base += (up - this.base) * share(CHASE.heightFollow, seconds)
    this.base = Math.max(up - CHASE.slack, Math.min(up + CHASE.slack, this.base))
  }

  /** Moves sideways out of a wall. Going closer to the bike instead would make the picture pump in every underpass. */
  private stepAside(
    state: BikeState,
    terrain: Terrain,
    x: number,
    y: number,
    height: number,
    seconds: number,
  ): void {
    const touch = terrain.touch(x, y, CHASE.keepAway, height - 0.3, height + 0.2, state.x, state.y)
    const [wantedX, wantedY] = touch
      ? [touch.normalX * touch.depth, touch.normalY * touch.depth]
      : [0, 0]
    const speed = share(touch ? 16 : 3, seconds)
    this.asideX += (wantedX - this.asideX) * speed
    this.asideY += (wantedY - this.asideY) * speed
  }

  /** How far back the camera can go before a wall would stand between it and the bike. */
  private freeDistance(
    { x, y }: BikeState,
    terrain: Terrain,
    s: number,
    c: number,
    wanted: number,
    height: number,
  ): number {
    for (let away: number = CHASE.closest; away < wanted; away += 0.45) {
      const [px, py] = [x - s * away, y - c * away]
      if (terrain.touch(px, py, 0.08, height - 0.2, height + 0.1, x, y))
        return Math.max(CHASE.closest, away - 0.45)
    }
    return wanted
  }
}
