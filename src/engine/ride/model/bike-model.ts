import { Group, Mesh, type BufferGeometry, type Object3D } from 'three/webgpu'
import { BIKE } from '@/config/ride.ts'
import { DRAW_ORDER, LAYER, onLayers } from '@/engine/city/look/layers.ts'
import type { BikeState } from '../motorcycle.ts'
import { createBikeLook } from './bike-look.ts'
import { addBody, steeringShape, STEERING, wheelShape } from './bike-shape.ts'
import { addRider } from './rider-shape.ts'
import { ShapeWriter } from './shape-writer.ts'

/** Seconds for the foot to reach the ground. */
const FOOT_TIME = 0.28
/** Leaning on the left foot while standing. */
const STAND_LEAN = -0.075

/** The motorcycle and its rider as you see them. It only follows the numbers of the simulation. */
export class BikeModel {
  readonly root = new Group()
  /** Leans around the line where the tyres touch the street. */
  private readonly leaning = new Group()
  /** Moves with the springs. */
  private readonly sprung = new Group()
  private readonly steering = new Group()
  /** Only this one turns with the handlebar. */
  private readonly turning = new Group()
  private readonly frontWheel: Mesh
  private readonly backWheel: Mesh
  private readonly look = createBikeLook()

  constructor() {
    const body = new ShapeWriter()
    addBody(body)
    addRider(body)
    this.frontWheel = this.part(wheelShape(true))
    this.backWheel = this.part(wheelShape(false))
    const fork = this.part(steeringShape())

    // Three.js turns an object around its own middle, so the fork is moved there and back.
    const [x, y, z] = STEERING.at
    this.steering.position.set(x, y, z)
    this.steering.rotation.x = STEERING.rake
    const straight = new Group()
    straight.rotation.x = -STEERING.rake
    straight.add(fork, this.frontWheel)
    fork.position.set(-x, -y, -z)
    this.frontWheel.position.set(-x, BIKE.wheelRadius - y, -BIKE.wheelbase / 2 - z)
    this.turning.add(straight)
    this.steering.add(this.turning)
    this.backWheel.position.set(0, BIKE.wheelRadius, BIKE.wheelbase / 2)
    this.sprung.add(this.part(body.finish()))
    this.leaning.add(this.sprung, this.steering, this.backWheel)
    this.root.add(this.leaning)
    this.root.rotation.order = 'YXZ'
    this.root.visible = false
  }

  get material(): Mesh['material'] {
    return this.look.material
  }

  addTo(parent: Object3D): void {
    parent.add(this.root)
  }

  update(state: BikeState, braking: boolean, seconds: number): void {
    const { root, look } = this
    const still = Math.abs(state.speed) < 0.7
    const { foot } = look
    foot.value = Math.max(0, Math.min(1, foot.value + (seconds / FOOT_TIME) * (still ? 1 : -1)))
    look.braking.value += ((braking ? 1 : 0) - look.braking.value) * Math.min(1, seconds * 20)

    root.position.set(state.x, state.up, -state.y)
    root.rotation.y = -state.heading
    root.rotation.x = state.pitch
    this.leaning.rotation.z = -state.lean - STAND_LEAN * foot.value
    this.sprung.position.y = -Math.abs(state.squat) * 0.012 - Math.max(0, state.squat) * 0.02
    this.sprung.rotation.x = -state.squat * 0.035
    // At speed a hand moves the handlebar only a little.
    this.turning.rotation.y = -state.steer * (0.42 / (1 + Math.abs(state.speed) * 0.28))
    const roll = -state.rolled / BIKE.wheelRadius
    this.frontWheel.rotation.x = roll
    this.backWheel.rotation.x = roll
  }

  dispose(): void {
    this.root.removeFromParent()
    this.root.traverse((object) => {
      if (object instanceof Mesh) (object.geometry as BufferGeometry).dispose()
    })
    this.look.material.dispose()
  }

  private part(geometry: BufferGeometry): Mesh {
    const mesh = new Mesh(geometry, this.look.material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    // Before the lids above underpasses. Drawn later, the bike would disappear behind them.
    mesh.renderOrder = DRAW_ORDER.below
    onLayers(mesh, LAYER.picture, LAYER.rider)
    return mesh
  }
}
