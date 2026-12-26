import earcut from 'earcut'
import type { Coordinates } from '@/shared/tile.ts'

export interface Triangles {
  /** All rings behind each other: x0, y0, x1, y1, … */
  readonly points: readonly number[]
  readonly index: readonly number[]
}

/** Divides a shape with holes into triangles, the only thing a graphics card can draw. They run anticlockwise. */
export function triangulate(rings: readonly Coordinates[]): Triangles {
  const points = rings.flat()
  const holes: number[] = []
  let count = 0
  for (const ring of rings.slice(0, -1)) {
    count += ring.length / 2
    holes.push(count)
  }
  const index = earcut(points, holes)
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] as number, index[i + 1] as number, index[i + 2] as number]
    const [ax, ay] = [points[a * 2] as number, points[a * 2 + 1] as number]
    const cross =
      ((points[b * 2] as number) - ax) * ((points[c * 2 + 1] as number) - ay) -
      ((points[c * 2] as number) - ax) * ((points[b * 2 + 1] as number) - ay)
    if (cross < 0) [index[i + 1], index[i + 2]] = [c, b]
  }
  return { points, index }
}
