import type { Shape } from './shapes.ts'

/** A surface around soft shapes, as lists of numbers: right, up and out for every corner. */
export interface Skin {
  readonly position: readonly number[]
  readonly normal: readonly number[]
  readonly index: readonly number[]
}

export interface SkinOptions {
  /** Metres between two corners of the surface. Smaller is finer and has more triangles. */
  readonly cell: number
  /** How far two shapes melt into each other, in metres. */
  readonly melt: number
  /** Nothing is built further back than this, for figures that grow out of a wall. */
  readonly back?: number
}

const FAR = 1e3

/**
 * Turns shapes into triangles. The space around them is divided into small cubes. Where the surface passes through a
 * cube, one corner is placed in its middle, and neighbouring cubes are joined. The method is called surface nets.
 */
export function skinOf(shapes: readonly Shape[], { cell, melt, back }: SkinOptions): Skin {
  const reach = melt + cell * 2
  const low = [0, 1, 2].map((axis) => Math.min(...shapes.map((s) => s.low[axis] ?? 0)) - reach)
  const high = [0, 1, 2].map((axis) => Math.max(...shapes.map((s) => s.high[axis] ?? 0)) + reach)
  if (back !== undefined) low[2] = Math.max(low[2] ?? 0, back)
  const [x0 = 0, y0 = 0, z0 = 0] = low
  const [nx = 0, ny = 0, nz = 0] = low.map(
    (from, axis) => Math.max(1, Math.ceil(((high[axis] ?? 0) - from) / cell)) + 1,
  )
  const field = new Float32Array(nx * ny * nz).fill(FAR)
  const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k)

  for (const { low: from, high: to, distance } of shapes) {
    const range = (axis: 0 | 1 | 2, start: number, count: number): [number, number] => [
      Math.max(0, Math.floor((from[axis] - reach - start) / cell)),
      Math.min(count - 1, Math.ceil((to[axis] + reach - start) / cell)),
    ]
    const [[i0, i1], [j0, j1], [k0, k1]] = [range(0, x0, nx), range(1, y0, ny), range(2, z0, nz)]
    for (let k = k0; k <= k1; k++)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const here = at(i, j, k)
          const next = distance(x0 + i * cell, y0 + j * cell, z0 + k * cell)
          const old = field[here] ?? FAR
          const near = Math.max(0, melt - Math.abs(old - next)) / (melt || 1)
          field[here] = Math.min(old, next) - near * near * melt * 0.25
        }
  }

  const position: number[] = []
  const normal: number[] = []
  const index: number[] = []
  const corners = new Int32Array(nx * ny * nz).fill(-1)
  const value = new Float32Array(8)
  for (let k = 0; k + 1 < nz; k++)
    for (let j = 0; j + 1 < ny; j++)
      for (let i = 0; i + 1 < nx; i++) {
        let inside = 0
        for (let c = 0; c < 8; c++) {
          const v = field[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] ?? FAR
          value[c] = v
          if (v < 0) inside++
        }
        if (inside === 0 || inside === 8) continue
        // The average of all places where the surface cuts an edge of this cube.
        const sum = [0, 0, 0]
        let cuts = 0
        for (let c = 0; c < 8; c++)
          for (const step of [1, 2, 4]) {
            if (c & step) continue
            const [a, b] = [value[c] ?? 0, value[c | step] ?? 0]
            if (a < 0 === b < 0) continue
            const t = a / (a - b)
            cuts++
            for (let axis = 0; axis < 3; axis++)
              sum[axis] = (sum[axis] ?? 0) + ((c >> axis) & 1) + (1 << axis === step ? t : 0)
          }
        const slope = [0, 1, 2].map((axis) => {
          let grow = 0
          for (let c = 0; c < 8; c++) grow += (c >> axis) & 1 ? (value[c] ?? 0) : -(value[c] ?? 0)
          return grow
        })
        const length = Math.hypot(slope[0] ?? 0, slope[1] ?? 0, slope[2] ?? 0) || 1
        corners[at(i, j, k)] = position.length / 3
        position.push(
          x0 + (i + (sum[0] ?? 0) / cuts) * cell,
          y0 + (j + (sum[1] ?? 0) / cuts) * cell,
          z0 + (k + (sum[2] ?? 0) / cuts) * cell,
        )
        normal.push(...slope.map((s) => s / length))
      }

  /** Joins the four cubes around an edge that the surface cuts. */
  const join = (a: number, b: number, c: number, d: number, outwards: boolean): void => {
    const [p, q, r, s] = [corners[a], corners[b], corners[c], corners[d]] as [
      number,
      number,
      number,
      number,
    ]
    if (p < 0 || q < 0 || r < 0 || s < 0) return
    if (outwards) index.push(p, q, r, p, r, s)
    else index.push(p, r, q, p, s, r)
  }
  for (let k = 0; k + 1 < nz; k++)
    for (let j = 0; j + 1 < ny; j++)
      for (let i = 0; i + 1 < nx; i++) {
        const here = field[at(i, j, k)] ?? FAR
        const solid = here < 0
        if (j > 0 && k > 0 && solid !== (field[at(i + 1, j, k)] ?? FAR) < 0)
          join(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), solid)
        if (i > 0 && k > 0 && solid !== (field[at(i, j + 1, k)] ?? FAR) < 0)
          join(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), solid)
        if (i > 0 && j > 0 && solid !== (field[at(i, j, k + 1)] ?? FAR) < 0)
          join(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), solid)
      }
  return { position, normal, index }
}
