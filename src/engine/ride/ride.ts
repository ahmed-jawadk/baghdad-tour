import type { Object3D, PerspectiveCamera, Vector3 } from 'three/webgpu'
import { LOAD_AHEAD, STEP } from '@/config/ride.ts'
import type { RadioAction } from '@/engine/radio/radio.ts'
import { ChaseCamera } from './chase-camera.ts'
import { EngineSound, type SoundOutlet } from './engine-sound.ts'
import { BikeModel } from './model/bike-model.ts'
import { blend, Motorcycle, standing, type BikeState, type Controls } from './motorcycle.ts'
import { RiderInput } from './rider-input.ts'
import { BusyTerrain } from './busy-terrain.ts'
import type { CityTerrain, RoadSpot, Touch } from './terrain.ts'

/** After a long pause, such as another browser tab, time must not run after itself. */
const MOST_STEPS = 6

/** What the speed display shows. */
export interface RideNumbers {
  /** Kilometres per hour, never negative. */
  readonly speed: number
}

/** One ride: the simulation in fixed steps, and what you see and hear of it in every picture. */
export class Ride {
  readonly model = new BikeModel()
  private readonly terrain: CityTerrain
  private readonly busy: BusyTerrain
  private readonly input: RiderInput
  private readonly chase = new ChaseCamera()
  private readonly sound = new EngineSound()
  private bike: Motorcycle | null = null
  private before: BikeState = standing(0, 0, 0, 0)
  private shown: BikeState = this.before
  private rest = 0

  constructor(options: {
    parent: Object3D
    terrain: CityTerrain
    /** Who drives where the bike wants to be. */
    meet: (x: number, y: number, radius: number, low: number, high: number) => Touch | null
    onLeave: () => void
    onRadio: (action: RadioAction) => void
    onMute: () => void
  }) {
    this.terrain = options.terrain
    this.busy = new BusyTerrain(options.terrain, options.meet)
    this.model.addTo(options.parent)
    this.input = new RiderInput({
      rescue: () => this.rescue(),
      leave: options.onLeave,
      radio: options.onRadio,
      mute: options.onMute,
    })
  }

  /** True from the moment the camera begins to come down. */
  get active(): boolean {
    return this.bike !== null
  }

  /** True when the camera has arrived behind the bike. */
  get landed(): boolean {
    return this.active && this.chase.landed
  }

  /** The bike as it is on screen now. */
  get state(): BikeState {
    return this.shown
  }

  get numbers(): RideNumbers {
    return { speed: Math.abs(this.shown.speed) * 3.6 }
  }

  /** Where the camera looks. */
  get target(): Vector3 {
    return this.chase.target
  }

  /** The part of the city you will reach soon, which should be loaded first. */
  get ahead(): { x: number; y: number } {
    const { x, y, heading, speed } = this.shown
    const metres = 40 + Math.max(0, speed) * LOAD_AHEAD
    return { x: x + Math.sin(heading) * metres, y: y + Math.cos(heading) * metres }
  }

  /** Sounds of others go through the same loudspeaker. */
  get outlet(): SoundOutlet {
    return this.sound.outlet
  }

  set mute(on: boolean) {
    this.sound.mute = on
  }

  /** Of the motorcycle and everybody around it, from 0 to 1. */
  set volume(share: number) {
    this.sound.volume = share
  }

  /** Makes the whole street quieter. */
  set hush(on: boolean) {
    this.sound.hush = on
  }

  /** From the touch buttons. */
  set hands(controls: Controls) {
    this.input.touch = controls
  }

  /** Browsers allow sound only after a click, so this must be called there. */
  wake(): void {
    this.sound.wake()
  }

  /** `facing` is where the rider looks first, in radians clockwise from north. Without it, along the street. */
  begin(
    spot: RoadSpot,
    from: { eye: Vector3; look: Vector3 } | null,
    facing: number = spot.heading,
  ): void {
    this.place(spot)
    this.chase.begin(this.shown, from, facing)
    this.model.root.visible = true
    this.input.active = true
    this.sound.start()
  }

  end(): void {
    this.bike = null
    this.model.root.visible = false
    this.input.active = false
    this.sound.pause()
  }

  lookAround(dx: number, dy: number): void {
    this.chase.turn(dx, dy)
  }

  /** Puts the bike back on the nearest street, for somebody who is stuck. */
  rescue(): void {
    const { x, y, heading } = this.shown
    const spot = this.terrain.nearestRoad(x, y, heading)
    if (!spot || !this.active) return
    this.place(spot)
    this.chase.begin(this.shown, null)
  }

  update(seconds: number, camera: PerspectiveCamera): void {
    const { bike, chase, sound } = this
    if (!bike) return
    const controls = chase.landed ? this.input.read() : { throttle: 0, brake: 0, steer: 0 }
    this.rest = Math.min(this.rest + seconds, MOST_STEPS * STEP)
    while (this.rest >= STEP) {
      this.rest -= STEP
      this.before = bike.state
      const { flying } = bike.news
      bike.step(controls)
      const landed = flying && !bike.news.flying
      const hit = bike.news.bump / 9 + (landed ? Math.max(0, -this.before.climb) / 7 : 0)
      const kerb =
        Math.abs(bike.state.pitch - this.before.pitch) * Math.min(1, bike.state.speed / 6)
      if (hit > 0.06 || kerb > 0.014) {
        const strength = Math.min(1, Math.max(hit, kerb * 9))
        chase.bump(strength * 0.6)
        sound.knock(strength)
      }
    }
    this.shown = blend(this.before, bike.state, this.rest / STEP)
    this.model.update(this.shown, controls.brake > 0, seconds)
    chase.update(this.shown, this.terrain, camera, seconds)
    sound.update(this.shown)
  }

  dispose(): void {
    this.input.dispose()
    this.sound.dispose()
    this.model.dispose()
  }

  private place({ x, y, up, heading }: RoadSpot): void {
    const { height } = this.terrain.footing(x, y, up)
    this.before = this.shown = standing(x, y, height, heading)
    this.bike = new Motorcycle(this.busy, this.shown)
    this.rest = 0
  }
}
