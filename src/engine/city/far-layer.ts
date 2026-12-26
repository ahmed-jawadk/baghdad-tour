import {
  Mesh,
  type InstancedBufferGeometry,
  type Material,
  type Object3D,
  type Vector3,
} from 'three/webgpu'
import type { CityFiles } from '@/engine/world/city-index.ts'
import { CHUNK_SIZE } from '@/shared/far.ts'
import { tileKey } from '@/shared/tile.ts'
import { NUMBERS_PER_BOX } from './build/box-writer.ts'
import type { CityLoader } from './loader.ts'
import { LAYER, onLayers } from './look/layers.ts'
import { ballAround, boxGeometry, freeMesh } from './shapes.ts'

const TALLEST = 130
const KEEP_EXTRA = 1200
/** From this many metres on, only this share of the buildings is drawn. */
const SHARES = [
  { from: 5000, share: 0.35 },
  { from: 3200, share: 0.6 },
] as const

/** Every building further away, as simple boxes in squares of two kilometres. */
export class FarLayer {
  private readonly chunks = new Map<string, Mesh>()
  private missing = Infinity
  private readonly parent: Object3D
  private readonly files: CityFiles
  private readonly loader: CityLoader
  private readonly material: Material
  private readonly reach: number
  private readonly onChange: () => void

  constructor(options: {
    parent: Object3D
    files: CityFiles
    loader: CityLoader
    material: Material
    reach: number
    onChange: () => void
  }) {
    this.parent = options.parent
    this.files = options.files
    this.loader = options.loader
    this.material = options.material
    this.reach = options.reach
    this.onChange = options.onChange
  }

  get complete(): boolean {
    return this.missing === 0
  }

  /** Asks for squares that are missing around the camera and removes those that are too far away. */
  load(eye: Vector3): void {
    const steps = Math.ceil(this.reach / CHUNK_SIZE)
    const [ex, ey] = [Math.floor(eye.x / CHUNK_SIZE), Math.floor(-eye.z / CHUNK_SIZE)]
    const wanted: { key: string; distance: number }[] = []
    for (let cx = ex - steps; cx <= ex + steps; cx++) {
      for (let cy = ey - steps; cy <= ey + steps; cy++) {
        const key = tileKey(cx, cy)
        const distance = this.distanceTo(cx, cy, eye)
        if (distance < this.reach && !this.chunks.has(key) && this.files.chunks.has(key))
          wanted.push({ key, distance })
      }
    }
    this.missing = wanted.length
    wanted.sort((a, b) => a.distance - b.distance)
    for (const { key } of wanted)
      if (
        !this.loader.request({
          kind: 'far',
          key: `far ${key}`,
          url: this.files.url(`far/${key}.bin`),
        })
      )
        break
    for (const [key, mesh] of this.chunks) {
      const [cx = 0, cy = 0] = key.split('_').map(Number)
      const distance = this.distanceTo(cx, cy, eye)
      if (distance > this.reach + KEEP_EXTRA) this.hide(key, mesh)
      else this.simplify(mesh, distance)
    }
  }

  receive(jobKey: string, boxes: Float32Array<ArrayBuffer>): void {
    const key = jobKey.replace('far ', '')
    if (this.chunks.has(key)) return
    const [cx = 0, cy = 0] = key.split('_').map(Number)
    const mesh = new Mesh(boxGeometry(boxes, ballAround(CHUNK_SIZE, TALLEST)), this.material)
    mesh.userData['boxes'] = boxes.length / NUMBERS_PER_BOX
    mesh.position.set(cx * CHUNK_SIZE, 0, -cy * CHUNK_SIZE)
    mesh.updateMatrixWorld()
    mesh.matrixAutoUpdate = false
    mesh.castShadow = true
    mesh.receiveShadow = true
    onLayers(mesh, LAYER.picture, LAYER.highShadow)
    this.parent.add(mesh)
    this.chunks.set(key, mesh)
    this.onChange()
  }

  dispose(): void {
    for (const [key, mesh] of this.chunks) this.hide(key, mesh)
  }

  private distanceTo(cx: number, cy: number, eye: Vector3): number {
    const beyond = (value: number, low: number): number =>
      Math.max(low - value, 0, value - low - CHUNK_SIZE)
    return Math.hypot(beyond(eye.x, cx * CHUNK_SIZE), beyond(-eye.z, cy * CHUNK_SIZE))
  }

  /** The list begins with the largest buildings, so a shorter list leaves out what is too small to see. */
  private simplify(mesh: Mesh, distance: number): void {
    const { share } = SHARES.find(({ from }) => distance >= from) ?? { share: 1 }
    const geometry = mesh.geometry as InstancedBufferGeometry
    geometry.instanceCount = Math.ceil((mesh.userData['boxes'] as number) * share)
  }

  private hide(key: string, mesh: Mesh): void {
    freeMesh(mesh)
    this.chunks.delete(key)
  }
}
