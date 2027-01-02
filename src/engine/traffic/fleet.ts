import {
  BufferAttribute,
  DynamicDrawUsage,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Group,
  Mesh,
  Sphere,
  Vector3,
  type Material,
  type Object3D,
} from 'three/webgpu'
import type { Quality } from '@/config/city.ts'
import { VEHICLE_COLOURS } from '@/config/vehicle-colours.ts'
import { LIGHT_POLE, VEHICLE_TYPES, type FleetKind } from '@/config/traffic.ts'
import { DRAW_ORDER, LAYER, onLayers } from '@/engine/city/look/layers.ts'
import { freeMesh } from '@/engine/city/shapes.ts'
import { seededRandom } from '@/shared/random.ts'
import { CORNER, VEHICLE } from './fleet-look.ts'
import type { FleetModels } from './models/all-models.ts'
import { drawnAs, type ModelName } from './models/drawn-as.ts'
import { CORNER_NUMBERS, type ModelData } from './models/vehicle-writer.ts'
import type { Traffic } from './traffic.ts'
import { blendPose } from './pose.ts'

/** Numbers for each vehicle: place, pose, colours and state, four each. */
const VEHICLE_NUMBERS = 16
/** Metres that a pair of legs moves on in one full turn: one turn of the pedals, or two steps. */
const TURN_LENGTH: Partial<Record<FleetKind, number>> = { bicycle: 5.4, handcart: 1.32 }
const LAMPS = { red: 3, amber: 4, green: 5 } as const

/** What makes one vehicle different from the next of its kind. Worked out once from its number. */
interface Looks {
  readonly paint: number
  readonly second: number
  readonly clothes: number
  readonly variant: number
  /** From 0 to 1. Decides about everything that only some have, such as a passenger. */
  readonly luck: number
}

const packed = (hex: string): number => parseInt(hex.slice(1), 16)

export function looksOf(kind: FleetKind, number: number): Looks {
  const random = seededRandom(number * 7919 + 13)
  random()
  const pick = (list: readonly string[]): number =>
    packed(list[Math.floor(random() * list.length)] ?? '#888888')
  const { paint, second, clothes } = VEHICLE_COLOURS[kind]
  const { variants } = drawnAs(kind)
  return {
    ...{ paint: pick(paint), second: pick(second), clothes: pick(clothes) },
    ...{ variant: variants[Math.floor(random() * variants.length)] ?? 0, luck: random() },
  }
}

/** One model with room for many vehicles, drawn in one go. */
class Crowd {
  readonly mesh: Mesh
  private readonly numbers: Float32Array<ArrayBuffer>
  private readonly buffer: InstancedInterleavedBuffer
  private readonly geometry = new InstancedBufferGeometry()
  private count = 0

  constructor({ corners, index }: ModelData, room: number, material: Material) {
    const { geometry } = this
    const shape = new InterleavedBuffer(corners, CORNER_NUMBERS)
    const add = (name: string, size: number, offset: number): void => {
      geometry.setAttribute(name, new InterleavedBufferAttribute(shape, size, offset))
    }
    add('position', 3, 0)
    add('gloss', 1, 3)
    add('normal', 3, 4)
    add('lamp', 1, 7)
    Object.values(CORNER).forEach((name, i) => add(name, 4, 8 + i * 4))
    geometry.setIndex(new BufferAttribute(index, 1))
    this.numbers = new Float32Array(room * VEHICLE_NUMBERS)
    this.buffer = new InstancedInterleavedBuffer(this.numbers, VEHICLE_NUMBERS)
    this.buffer.setUsage(DynamicDrawUsage)
    Object.values(VEHICLE).forEach((name, i) =>
      geometry.setAttribute(name, new InterleavedBufferAttribute(this.buffer, 4, i * 4)),
    )
    // One, so that everything can be prepared. The first picture sets the real number.
    geometry.instanceCount = 1
    geometry.boundingSphere = new Sphere(new Vector3(), 1)
    this.mesh = new Mesh(geometry, material)
    // They are everywhere around you, so there is nothing to skip.
    this.mesh.frustumCulled = false
    this.mesh.castShadow = true
    this.mesh.receiveShadow = true
    // Before the lids above underpasses, like your motorcycle. Otherwise half of a bus disappears behind them.
    this.mesh.renderOrder = DRAW_ORDER.below
  }

  begin(): void {
    this.count = 0
  }

  add(numbers: readonly number[]): void {
    if ((this.count + 1) * VEHICLE_NUMBERS > this.numbers.length) return
    this.numbers.set(numbers, this.count * VEHICLE_NUMBERS)
    this.count++
  }

  finish(): void {
    this.geometry.instanceCount = this.count
    this.mesh.visible = this.count > 0
    if (this.count === 0) return
    this.buffer.clearUpdateRanges()
    this.buffer.addUpdateRange(0, this.count * VEHICLE_NUMBERS)
    this.buffer.needsUpdate = true
  }
}

/** Shows the traffic: finds out what is close enough to matter, and hands the numbers to the graphics card. */
export class Fleet {
  /** Not visible until the graphics card knows how to draw it. */
  readonly root = new Group()
  private readonly material: Material
  private readonly quality: Quality
  private readonly crowds = new Map<ModelName, { readonly near: Crowd; readonly far: Crowd }>()
  private readonly looks = new Map<number, Looks>()
  /** All places are stored relative to this point, because small numbers are more precise on a graphics card. */
  private readonly middle = { x: 0, y: 0 }

  constructor(options: { parent: Object3D; material: Material; quality: Quality }) {
    options.parent.add(this.root)
    this.root.visible = false
    this.material = options.material
    this.quality = options.quality
  }

  get ready(): boolean {
    return this.crowds.size > 0
  }

  receive(models: FleetModels): void {
    const names = Object.keys(models) as ModelName[]
    for (const name of names) {
      const few = name === 'tram' ? 1 : name === 'light' ? 40 : this.quality.vehicles
      const crowd = (model: ModelData, room: number): Crowd => {
        const made = new Crowd(model, room, this.material)
        this.root.add(made.mesh)
        return made
      }
      const pair = {
        near: crowd(models[name].near, Math.min(few, 40)),
        far: crowd(models[name].far, few),
      }
      onLayers(pair.near.mesh, LAYER.picture, LAYER.traffic)
      onLayers(pair.far.mesh, LAYER.picture, LAYER.traffic)
      this.crowds.set(name, pair)
    }
  }

  /** `eye` is the camera, and `reach` how far away a vehicle is still drawn. */
  update(traffic: Traffic, eye: Vector3, reach: number): void {
    if (!this.ready) return
    const { middle, quality } = this
    if (Math.hypot(eye.x - middle.x, -eye.z - middle.y) > 300) {
      middle.x = Math.round(eye.x)
      middle.y = Math.round(-eye.z)
    }
    for (const { near, far } of this.crowds.values())
      for (const crowd of [near, far]) {
        crowd.mesh.position.set(middle.x, 0, -middle.y)
        crowd.begin()
      }
    const { share } = traffic
    for (const { kind, before, pose, braking, number, grown } of traffic.shown()) {
      const { x, y, up, heading, pitch, lean, rolled } = blendPose(before, pose, share)
      const away = Math.hypot(x - eye.x, y + eye.z, up - eye.y)
      const crowds = this.crowds.get(drawnAs(kind).model)
      if (!crowds || away > reach) continue
      const { paint, second, clothes, variant, luck } = this.looksOf(kind, number)
      const turn = TURN_LENGTH[kind]
      const size = VEHICLE_TYPES[kind].length > 6 ? 1.6 : 1
      crowds[away < quality.fineVehicles * size ? 'near' : 'far'].add([
        ...[x - middle.x, up, middle.y - y, heading],
        ...[pitch, lean, rolled, turn ? (rolled / turn) * Math.PI * 2 : 0],
        ...[paint, second, clothes, grown * grown * (3 - 2 * grown)],
        ...[braking ? 1 : 0, variant, luck, 0],
      ])
    }
    this.addLights(traffic, eye, reach)
    for (const { near, far } of this.crowds.values()) {
      near.finish()
      far.finish()
    }
    if (this.looks.size > 2000) this.looks.clear()
  }

  dispose(): void {
    for (const { near, far } of this.crowds.values()) {
      freeMesh(near.mesh)
      freeMesh(far.mesh)
    }
    this.crowds.clear()
    this.root.removeFromParent()
  }

  /** The poles stand on the pavement at the right side of the street. */
  private addLights(traffic: Traffic, eye: Vector3, reach: number): void {
    const crowds = this.crowds.get('light')
    if (!crowds) return
    const { middle, quality } = this
    for (const signal of traffic.lights) {
      const aside = signal.half + LIGHT_POLE.behindKerb
      const [x, y] = [
        signal.x + Math.cos(signal.heading) * aside,
        signal.y - Math.sin(signal.heading) * aside,
      ]
      const away = Math.hypot(x - eye.x, y + eye.z, eye.y)
      if (away > reach) continue
      crowds[away < quality.fineVehicles * 1.4 ? 'near' : 'far'].add([
        ...[x - middle.x, 0, middle.y - y, signal.heading],
        ...[0, 0, 0, 0],
        ...[0, 0, 0, 1],
        ...[LAMPS[traffic.lightOf(signal)], 0, 0, 0],
      ])
    }
  }

  private looksOf(kind: FleetKind, number: number): Looks {
    let looks = this.looks.get(number)
    if (!looks) {
      looks = looksOf(kind, number)
      this.looks.set(number, looks)
    }
    return looks
  }
}
