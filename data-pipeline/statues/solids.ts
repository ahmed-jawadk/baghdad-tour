import { cross, dot, length, scale, sub, unit, type Vec } from './vector.ts'
import type { Clay } from './clay.ts'

/** Shapes of welded metal: flat sides and sharp edges, and limbs that get thinner. */
export interface Solid {
  /** Metres to the surface, negative inside. */
  readonly away: (p: Vec) => number
  readonly low: Vec
  readonly high: Vec
}

const extent = (points: readonly Vec[], more: number): Pick<Solid, 'low' | 'high'> => {
  const side = (pick: (...list: number[]) => number, by: number): Vec =>
    [0, 1, 2].map((axis) => pick(...points.map((p) => p[axis as 0])) + by) as unknown as Vec
  return { low: side(Math.min, -more), high: side(Math.max, more) }
}

/** The tight skin around a few points, as if paper was wrapped around them. */
export function hull(points: readonly Vec[]): Solid {
  const planes: (readonly [out: Vec, far: number])[] = []
  points.forEach((a, i) =>
    points.slice(i + 1).forEach((b, j) =>
      points.slice(i + j + 2).forEach((c) => {
        const across = cross(sub(b, a), sub(c, a))
        if (length(across) < 1e-9) return
        for (const out of [unit(across), scale(unit(across), -1)]) {
          const far = dot(out, a)
          const known = planes.some(([o, f]) => dot(o, out) > 0.9999 && Math.abs(f - far) < 1e-6)
          if (!known && points.every((p) => dot(out, p) < far + 1e-6)) planes.push([out, far])
        }
      }),
    ),
  )
  return {
    ...extent(points, 0),
    away: (p) => planes.reduce((most, [out, far]) => Math.max(most, dot(out, p) - far), -Infinity),
  }
}

/** A flat sheet of metal with three or more corners. */
export function sheet(corners: readonly Vec[], thick: number): Solid {
  const [a, b, c] = corners
  if (!a || !b || !c) throw new Error('A sheet needs three corners')
  const half = scale(unit(cross(sub(b, a), sub(c, a))), thick / 2)
  return hull(corners.flatMap((p) => [sub(p, half), sub(p, scale(half, -1))]))
}

/** A round limb from one place to the next, with its thickness at both. */
export function limb(a: Vec, thick: number, b: Vec, thin: number): Solid {
  const way = sub(b, a)
  const long = dot(way, way) || 1
  return {
    ...extent([a, b], Math.max(thick, thin)),
    away: (p) => {
      const share = Math.max(0, Math.min(1, dot(sub(p, a), way) / long))
      return (
        length(
          sub(
            p,
            [0, 1, 2].map((k) => (a[k as 0] ?? 0) + (way[k as 0] ?? 0) * share) as unknown as Vec,
          ),
        ) -
        thick -
        (thin - thick) * share
      )
    },
  }
}

/** Welds a shape onto the clay. Only the cubes around it are looked at. */
export function weld(clay: Clay, { away, low, high }: Solid): void {
  const near = clay.cell * 4
  const wider = (place: Vec, by: number): Vec => [place[0] + by, place[1] + by, place[2] + by]
  clay.work(
    (distance, x, y, z) => Math.min(distance, away([x, y, z])),
    wider(low, -near),
    wider(high, near),
  )
}
