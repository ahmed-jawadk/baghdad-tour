import type { MeshData } from '../../src/engine/city/build/mesh-writer.ts'

/** Every triangle must look the same way as its corners say. Otherwise it would be invisible. */
export function wrongTriangles({ position, normal, index }: MeshData): number {
  let wrong = 0
  const at = (list: Float32Array | Int8Array, i: number, size: number): number[] =>
    [0, 1, 2].map((axis) => list[i * size + axis] ?? 0)
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((corner) => index[i + corner] ?? 0) as [number, number, number]
    const [p, q, r] = [a, b, c].map((n) => at(position, n, 3)) as [number[], number[], number[]]
    const [u, v] = [q, r].map((point) => point.map((n, axis) => n - (p[axis] ?? 0))) as [
      number[],
      number[],
    ]
    const cross = [
      (u[1] ?? 0) * (v[2] ?? 0) - (u[2] ?? 0) * (v[1] ?? 0),
      (u[2] ?? 0) * (v[0] ?? 0) - (u[0] ?? 0) * (v[2] ?? 0),
      (u[0] ?? 0) * (v[1] ?? 0) - (u[1] ?? 0) * (v[0] ?? 0),
    ]
    const facing = at(normal, a, 4).reduce((sum, n, axis) => sum + n * (cross[axis] ?? 0), 0)
    if (facing < -1e-3) wrong++
  }
  return wrong
}
