/** Turns the number lists from the workers into objects that Three.js can draw. */
import {
  BufferAttribute,
  BufferGeometry,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Sphere,
  Vector3,
  type EventDispatcher,
  type Mesh,
} from 'three/webgpu'
import type { MeshData } from './build/mesh-writer.ts'
import type { TreeShape } from './build/tree-shapes.ts'
import { BOX_MORE, BOX_PLACE, BOX_SHAPE } from './look/boxes.ts'
import { TREE_PLACE } from './look/trees.ts'

/**
 * Takes a mesh out of the world and frees its memory.
 *
 * Three.js keeps notes about every drawn object on its material, and only a "dispose" message from the object removes
 * them. Our materials live as long as the city, so without the message every tile you ever visited stays in memory.
 */
export function freeMesh(mesh: Mesh): void {
  mesh.removeFromParent()
  ;(mesh as unknown as EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' })
  mesh.geometry.dispose()
}

/** A ball around a square of the city. What is outside the view is skipped, and this decides quickly. */
export const ballAround = (size: number, height: number): Sphere =>
  new Sphere(new Vector3(size / 2, height / 2, -size / 2), Math.hypot(size, size, height) / 2)

export function meshGeometry(data: MeshData, ball: Sphere | null): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(data.position, 3))
  geometry.setAttribute('normal', new BufferAttribute(data.normal, 4, true))
  geometry.setAttribute('tint', new BufferAttribute(data.colour, 4, true))
  geometry.setAttribute('detail', new BufferAttribute(data.detail, 4))
  geometry.setIndex(new BufferAttribute(data.index, 1))
  if (ball) geometry.boundingSphere = ball
  else geometry.computeBoundingSphere()
  return geometry
}

/** One invisible triangle with the same kinds of numbers as a real piece of the city. */
export const sampleMesh = (): MeshData => ({
  position: new Float32Array(9),
  normal: new Int8Array(12),
  colour: new Uint8Array(12),
  detail: new Float32Array(12),
  index: new Uint32Array([0, 1, 2]),
})

interface Cube {
  readonly position: Float32Array
  readonly normal: Float32Array
  readonly index: Uint16Array
}

/** A cube of one metre that stands on the ground. The bottom comes last, so it is easy to leave out. */
const CUBE = ((): Cube => {
  const faces = [
    { out: [0, 1, 0], a: [1, 0, 0], b: [0, 0, -1] },
    { out: [1, 0, 0], a: [0, 0, -1], b: [0, 1, 0] },
    { out: [-1, 0, 0], a: [0, 0, 1], b: [0, 1, 0] },
    { out: [0, 0, 1], a: [1, 0, 0], b: [0, 1, 0] },
    { out: [0, 0, -1], a: [-1, 0, 0], b: [0, 1, 0] },
    { out: [0, -1, 0], a: [1, 0, 0], b: [0, 0, 1] },
  ] as const
  const position: number[] = []
  const normal: number[] = []
  const index: number[] = []
  faces.forEach(({ out, a, b }, face) => {
    for (const [p, q] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const) {
      const corner = [0, 1, 2].map((i) => ((out[i] ?? 0) + (a[i] ?? 0) * p + (b[i] ?? 0) * q) / 2)
      position.push(corner[0] ?? 0, (corner[1] ?? 0) + 0.5, corner[2] ?? 0)
      normal.push(...out)
    }
    const first = face * 4
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  })
  return {
    position: new Float32Array(position),
    normal: new Float32Array(normal),
    index: new Uint16Array(index),
  }
})()

/** Nobody ever sees the bottom of a whole building. */
const OPEN_CUBE: Cube = { ...CUBE, index: CUBE.index.slice(0, 30) }

/** One cube, drawn once for every box in the list. `groups` names the groups of four numbers that a box has. */
function instancedCube(
  cube: Cube,
  boxes: Float32Array<ArrayBuffer>,
  ball: Sphere,
  groups: readonly string[],
): InstancedBufferGeometry {
  const stride = groups.length * 4
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(cube.position, 3))
  geometry.setAttribute('normal', new BufferAttribute(cube.normal, 3))
  geometry.setIndex(new BufferAttribute(cube.index, 1))
  const list = new InstancedInterleavedBuffer(boxes, stride)
  groups.forEach((name, i) =>
    geometry.setAttribute(name, new InterleavedBufferAttribute(list, 4, i * 4)),
  )
  geometry.instanceCount = boxes.length / stride
  geometry.boundingSphere = ball
  return geometry
}

/** Parts of the facade kit and other small things. */
export const boxGeometry = (
  boxes: Float32Array<ArrayBuffer>,
  ball: Sphere,
): InstancedBufferGeometry => instancedCube(CUBE, boxes, ball, [BOX_PLACE, BOX_SHAPE, BOX_MORE])

/** Whole buildings of the far city. */
export const farGeometry = (
  boxes: Float32Array<ArrayBuffer>,
  ball: Sphere,
): InstancedBufferGeometry => instancedCube(OPEN_CUBE, boxes, ball, [BOX_PLACE, BOX_SHAPE])

export function treeGeometry(
  shape: TreeShape,
  places: Float32Array<ArrayBuffer>,
  ball: Sphere,
): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(shape.position, 3))
  geometry.setAttribute('normal', new BufferAttribute(shape.normal, 3))
  geometry.setAttribute('uv', new BufferAttribute(shape.uv, 2))
  geometry.setAttribute('leafy', new BufferAttribute(shape.leafy, 1))
  geometry.setAttribute('shade', new BufferAttribute(shape.shade, 1))
  geometry.setIndex(new BufferAttribute(shape.index, 1))
  const list = new InstancedInterleavedBuffer(places, 4)
  geometry.setAttribute(TREE_PLACE, new InterleavedBufferAttribute(list, 4, 0))
  geometry.instanceCount = places.length / 4
  geometry.boundingSphere = ball
  return geometry
}
