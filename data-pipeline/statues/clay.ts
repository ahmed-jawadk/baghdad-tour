import type { Quads } from './rounder.ts'
import type { Vec } from './vector.ts'
import { Winding } from './winding.ts'

export type Box = readonly [low: Vec, high: Vec]

export interface Surface {
  readonly position: Float32Array
  readonly normal: Float32Array
  readonly index: Uint32Array
  /** See Skin in src/shared/statue.ts. */
  readonly hollow: Float32Array
}

/** Changes the distance to the surface at one place. Smaller means more clay. */
export type Work = (distance: number, x: number, y: number, z: number, cube: number) => number

const FAR = 9

/**
 * A block of clay as a grid of small cubes. Every cube knows how far it is from the surface, negative inside. Real
 * bodies go in, and then clay is added, cut and smoothed like in a workshop.
 */
export class Clay {
  readonly cell: number
  readonly low: Vec
  readonly size: readonly [number, number, number]
  field: Float32Array

  constructor(low: Vec, high: Vec, cell: number) {
    this.cell = cell
    this.low = low
    this.size = [0, 1, 2].map((k) =>
      Math.ceil(((high[k as 0] ?? 0) - (low[k as 0] ?? 0)) / cell),
    ) as unknown as [number, number, number]
    this.field = new Float32Array(this.size[0] * this.size[1] * this.size[2]).fill(FAR)
  }

  /** An empty block of the same size. */
  empty(): Clay {
    const { low, size, cell } = this
    const high: Vec = [
      low[0] + (size[0] - 0.5) * cell,
      low[1] + (size[1] - 0.5) * cell,
      low[2] + (size[2] - 0.5) * cell,
    ]
    return new Clay(low, high, cell)
  }

  copy(): Clay {
    const next = this.empty()
    next.field.set(this.field)
    return next
  }

  /** Fills this block with a body. */
  cast({ corners, quads }: Quads): this {
    const { cell, field, low, size } = this
    const [nx, ny, nz] = size
    const triangles = new Uint32Array(quads.length * 1.5)
    for (let i = 0, t = 0; i < quads.length; i += 4) {
      const [a = 0, b = 0, c = 0, d = 0] = quads.subarray(i, i + 4)
      triangles.set([a, b, c, a, c, d], t)
      t += 6
    }
    field.fill(FAR)
    const band = cell * 1.8
    const p = (i: number, k: number): number => corners[(triangles[i] ?? 0) * 3 + k] ?? 0
    for (let t = 0; t < triangles.length; t += 3) {
      const range = [0, 1, 2].map((k) => {
        const [a, b, c] = [p(t, k), p(t + 1, k), p(t + 2, k)]
        const from = (Math.min(a, b, c) - band - (low[k as 0] ?? 0)) / cell
        const to = (Math.max(a, b, c) + band - (low[k as 0] ?? 0)) / cell
        return [Math.max(0, Math.ceil(from)), Math.min((size[k as 0] ?? 0) - 1, Math.floor(to))]
      }) as [[number, number], [number, number], [number, number]]
      for (let k = range[2][0]; k <= range[2][1]; k++)
        for (let j = range[1][0]; j <= range[1][1]; j++)
          for (let i = range[0][0]; i <= range[0][1]; i++) {
            const here = i + nx * (j + ny * k)
            const away = toTriangle(
              low[0] + i * cell,
              low[1] + j * cell,
              low[2] + k * cell,
              p(t, 0),
              p(t, 1),
              p(t, 2),
              p(t + 1, 0),
              p(t + 1, 1),
              p(t + 1, 2),
              p(t + 2, 0),
              p(t + 2, 1),
              p(t + 2, 2),
            )
            if (away < (field[here] ?? 0)) field[here] = away
          }
    }
    const winding = new Winding(corners, triangles)
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++) {
        // Between two places near the surface, nothing changes, so only those need the slow question.
        let inside = false
        for (let i = 0; i < nx; i++) {
          const here = i + nx * (j + ny * k)
          if ((field[here] ?? 0) < FAR)
            inside = winding.at(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell) > 0.5
          if (inside) field[here] = -(field[here] ?? 0)
        }
      }
    return this.settle()
  }

  /** Measures all distances again from the surface. Needed after cutting, so that later offsets are even. */
  settle(): this {
    const { field, cell } = this
    const [nx, ny, nz] = this.size
    const [up, out] = [nx, nx * ny]
    const old = field.slice()
    field.fill(FAR)
    // How far the surface is along one line of cubes, as 1 / metres².
    const cut = (mine: number, before: number, after: number): number => {
      let share = Infinity
      if (before < 0 !== mine < 0) share = mine / (mine - before)
      if (after < 0 !== mine < 0) share = Math.min(share, mine / (mine - after))
      if (share === Infinity) return 0
      const way = Math.max(share, 1e-3) * cell
      return 1 / (way * way)
    }
    for (let k = 1; k < nz - 1; k++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const here = i + nx * (j + ny * k)
          const mine = old[here] ?? 0
          const sum =
            cut(mine, old[here - 1] ?? 0, old[here + 1] ?? 0) +
            cut(mine, old[here - up] ?? 0, old[here + up] ?? 0) +
            cut(mine, old[here - out] ?? 0, old[here + out] ?? 0)
          if (sum > 0) field[here] = 1 / Math.sqrt(sum)
        }
    for (let sweep = 0; sweep < 8; sweep++) {
      const sx = sweep & 1 ? -1 : 1
      const sy = sweep & 2 ? -1 : 1
      const sz = sweep & 4 ? -1 : 1
      for (let k = sz > 0 ? 1 : nz - 2; k > 0 && k < nz - 1; k += sz)
        for (let j = sy > 0 ? 1 : ny - 2; j > 0 && j < ny - 1; j += sy)
          for (let i = sx > 0 ? 1 : nx - 2; i > 0 && i < nx - 1; i += sx) {
            const here = i + nx * (j + ny * k)
            const x = Math.min(field[here - 1] ?? 0, field[here + 1] ?? 0)
            const y = Math.min(field[here - up] ?? 0, field[here + up] ?? 0)
            const z = Math.min(field[here - out] ?? 0, field[here + out] ?? 0)
            const now = field[here] ?? 0
            const a = Math.min(x, y, z)
            if (a + cell * 0.57 >= now) continue
            const c = Math.max(x, y, z)
            const b = x + y + z - a - c
            let next = a + cell
            if (next > b) {
              next = (a + b + Math.sqrt(Math.max(0, 2 * cell * cell - (a - b) * (a - b)))) / 2
              if (next > c) {
                const s = a + b + c
                const rest = s * s - 3 * (a * a + b * b + c * c - cell * cell)
                next = (s + Math.sqrt(Math.max(0, rest))) / 3
              }
            }
            if (next < now) field[here] = next
          }
    }
    for (let i = 0; i < field.length; i++) if ((old[i] ?? 0) < 0) field[i] = -(field[i] ?? 0)
    return this
  }

  /** Fills hollows that nobody can see from outside, such as the space behind closed lips. */
  solid(): this {
    const { field, size } = this
    const [nx, ny] = size
    const seen = new Uint8Array(field.length)
    const waiting = [0]
    seen[0] = 1
    const steps = [1, -1, nx, -nx, nx * ny, -nx * ny]
    while (waiting.length > 0) {
      const here = waiting.pop() ?? 0
      for (const step of steps) {
        const next = here + step
        if (next < 0 || next >= field.length || seen[next] || (field[next] ?? 0) < 0) continue
        seen[next] = 1
        waiting.push(next)
      }
    }
    for (let i = 0; i < field.length; i++)
      if (!seen[i] && (field[i] ?? 0) >= 0) field[i] = -this.cell
    return this
  }

  /**
   * A very smooth copy to measure from, for cloth that lies over a body. Measured distances are a little uneven a few
   * cubes away from the surface, and without the second smoothing that shows as small stairs.
   */
  under(radius: number): Clay {
    return this.copy()
      .soften(radius)
      .settle()
      .soften(this.cell * 2)
  }

  /** Works on every cube inside a box, or everywhere. */
  work(change: Work, from?: Vec, to?: Vec): this {
    const { cell, low, size, field } = this
    const side = (k: 0 | 1 | 2): [number, number] => [
      from ? Math.max(0, Math.floor((from[k] - low[k]) / cell)) : 0,
      to ? Math.min(size[k] - 1, Math.ceil((to[k] - low[k]) / cell)) : size[k] - 1,
    ]
    const [[i0, i1], [j0, j1], [k0, k1]] = [side(0), side(1), side(2)]
    for (let k = k0; k <= k1; k++)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const here = i + size[0] * (j + size[1] * k)
          field[here] = change(
            field[here] ?? 0,
            low[0] + i * cell,
            low[1] + j * cell,
            low[2] + k * cell,
            here,
          )
        }
    return this
  }

  /** The distance at any place, between the cubes too. */
  at(x: number, y: number, z: number): number {
    const { cell, low, size, field } = this
    const [u, v, w] = [(x - low[0]) / cell, (y - low[1]) / cell, (z - low[2]) / cell]
    const [i, j, k] = [Math.floor(u), Math.floor(v), Math.floor(w)]
    if (i < 0 || j < 0 || k < 0 || i > size[0] - 2 || j > size[1] - 2 || k > size[2] - 2) return FAR
    const [a, b, c] = [u - i, v - j, w - k]
    const here = i + size[0] * (j + size[1] * k)
    const up = size[0]
    const out = size[0] * size[1]
    const row = (at: number): number => (field[at] ?? 0) * (1 - a) + (field[at + 1] ?? 0) * a
    const sheet = (at: number): number => row(at) * (1 - b) + row(at + up) * b
    return sheet(here) * (1 - c) + sheet(here + out) * c
  }

  slope(x: number, y: number, z: number): Vec {
    const e = this.cell * 0.75
    const [a, b, c] = [
      this.at(x + e, y, z) - this.at(x - e, y, z),
      this.at(x, y + e, z) - this.at(x, y - e, z),
      this.at(x, y, z + e) - this.at(x, y, z - e),
    ]
    const size = Math.sqrt(a * a + b * b + c * c) || 1
    return [a / size, b / size, c / size]
  }

  /** Adds another block of the same size. Where both meet, `melt` metres flow into each other. */
  join(other: Clay, melt: number | ((x: number, y: number, z: number) => number) = 0): this {
    const much = typeof melt === 'number' ? (): number => melt : melt
    return this.work((d, x, y, z, i) => {
      const next = other.field[i] ?? 0
      // Far from both surfaces the corner between them does not matter.
      return Math.min(d, next) > 0.5 ? Math.min(d, next) : blend(d, next, much(x, y, z))
    })
  }

  /** Softens the surface. `radius` in metres, `share` says where, 0 to 1. */
  soften(radius: number, share?: (x: number, y: number, z: number) => number): this {
    const reach = Math.max(1, Math.round(radius / this.cell / 1.7))
    const soft = this.field.slice()
    for (let round = 0; round < 3; round++)
      for (const axis of [0, 1, 2] as const) this.average(soft, axis, reach)
    if (share) this.work((d, x, y, z) => d + this.soft(soft, x, y, z, d) * share(x, y, z))
    else this.field = soft
    return this
  }

  private soft(list: Float32Array, x: number, y: number, z: number, now: number): number {
    const [i, j, k] = [x - this.low[0], y - this.low[1], z - this.low[2]].map((v) =>
      Math.round(v / this.cell),
    ) as [number, number, number]
    return (list[i + this.size[0] * (j + this.size[1] * k)] ?? now) - now
  }

  private average(list: Float32Array, axis: 0 | 1 | 2, reach: number): void {
    const [nx, ny] = this.size
    const step = [1, nx, nx * ny][axis] ?? 1
    const count = this.size[axis]
    const line = new Float32Array(count)
    const others = ([0, 1, 2] as const).filter((k) => k !== axis)
    const [p = 0, q = 0] = others
    const steps = [1, nx, nx * ny]
    for (let a = 0; a < (this.size[p] ?? 0); a++)
      for (let b = 0; b < (this.size[q] ?? 0); b++) {
        const first = a * (steps[p] ?? 0) + b * (steps[q] ?? 0)
        let sum = 0
        for (let i = 0; i < count; i++) line[i] = list[first + i * step] ?? 0
        for (let i = -reach; i <= reach; i++) sum += line[Math.max(0, Math.min(count - 1, i))] ?? 0
        for (let i = 0; i < count; i++) {
          list[first + i * step] = sum / (reach * 2 + 1)
          sum +=
            (line[Math.min(count - 1, i + reach + 1)] ?? 0) - (line[Math.max(0, i - reach)] ?? 0)
        }
      }
  }

  /**
   * Walks away from every corner and looks how quickly the surface falls behind. In a fold it stays close. This is
   * called ambient occlusion, and here it costs almost nothing, because clay knows all its distances.
   */
  private hollows(position: readonly number[], normal: Float32Array): Float32Array {
    const measured = this.copy().settle()
    const steps = [2.5, 5, 9, 15].map((cubes) => cubes * this.cell)
    return Float32Array.from({ length: position.length / 3 }, (_, i) => {
      let closed = 0
      for (const [k, far] of steps.entries()) {
        const [x, y, z] = [0, 1, 2].map(
          (axis) => (position[i * 3 + axis] ?? 0) + (normal[i * 3 + axis] ?? 0) * far,
        ) as [number, number, number]
        closed += Math.max(0, 1 - Math.max(0, measured.at(x, y, z)) / far) * 0.5 ** k
      }
      return Math.min(1, closed * 0.85)
    })
  }

  /** The finished surface. The method is called surface nets, as in the game. */
  surface(): Surface {
    const { field, cell, low } = this
    const [nx, ny, nz] = this.size
    const ids = new Int32Array(field.length).fill(-1)
    const position: number[] = []
    const index: number[] = []
    const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1]
    for (let k = 0; k + 1 < nz; k++)
      for (let j = 0; j + 1 < ny; j++)
        for (let i = 0; i + 1 < nx; i++) {
          const here = i + nx * (j + ny * k)
          let inside = 0
          for (let c = 0; c < 8; c++) if ((field[here + (corner[c] ?? 0)] ?? 0) < 0) inside++
          if (inside === 0 || inside === 8) continue
          let [x, y, z, cuts] = [0, 0, 0, 0]
          for (let c = 0; c < 8; c++)
            for (const step of [1, 2, 4]) {
              if (c & step) continue
              const a = field[here + (corner[c] ?? 0)] ?? 0
              const b = field[here + (corner[c | step] ?? 0)] ?? 0
              if (a < 0 === b < 0) continue
              const t = a / (a - b)
              cuts++
              x += (c & 1) + (step === 1 ? t : 0)
              y += ((c >> 1) & 1) + (step === 2 ? t : 0)
              z += (c >> 2) + (step === 4 ? t : 0)
            }
          ids[here] = position.length / 3
          position.push(
            low[0] + (i + x / cuts) * cell,
            low[1] + (j + y / cuts) * cell,
            low[2] + (k + z / cuts) * cell,
          )
        }
    const face = (a: number, b: number, c: number, d: number, out: boolean): void => {
      const [p, q, r, s] = [ids[a] ?? -1, ids[b] ?? -1, ids[c] ?? -1, ids[d] ?? -1]
      if (p < 0 || q < 0 || r < 0 || s < 0) return
      if (out) index.push(p, q, r, p, r, s)
      else index.push(p, r, q, p, s, r)
    }
    const [X, Y, Z] = [1, nx, nx * ny]
    for (let k = 1; k + 1 < nz; k++)
      for (let j = 1; j + 1 < ny; j++)
        for (let i = 1; i + 1 < nx; i++) {
          const here = i + nx * (j + ny * k)
          const solid = (field[here] ?? 0) < 0
          if (solid !== (field[here + X] ?? 0) < 0)
            face(here - Y - Z, here - Z, here, here - Y, solid)
          if (solid !== (field[here + Y] ?? 0) < 0)
            face(here - X - Z, here - X, here, here - Z, solid)
          if (solid !== (field[here + Z] ?? 0) < 0)
            face(here - X - Y, here - Y, here, here - X, solid)
        }
    const normal = new Float32Array(position.length)
    for (let i = 0; i < position.length; i += 3)
      normal.set(this.slope(position[i] ?? 0, position[i + 1] ?? 0, position[i + 2] ?? 0), i)
    return {
      ...{ position: new Float32Array(position), normal, index: new Uint32Array(index) },
      hollow: this.hollows(position, normal),
    }
  }
}

/** The smaller of two distances, with a soft corner between them. */
export function blend(a: number, b: number, melt: number): number {
  if (melt <= 0) return Math.min(a, b)
  const near = Math.max(0, melt - Math.abs(a - b)) / melt
  return Math.min(a, b) - near * near * melt * 0.25
}

/** From a point to the nearest point of a triangle. See Christer Ericson, Real-Time Collision Detection, chapter 5. */
function toTriangle(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): number {
  const [ux, uy, uz] = [bx - ax, by - ay, bz - az]
  const [vx, vy, vz] = [cx - ax, cy - ay, cz - az]
  const away = (s: number, t: number): number => {
    const x = ax + ux * s + vx * t - px
    const y = ay + uy * s + vy * t - py
    const z = az + uz * s + vz * t - pz
    return Math.sqrt(x * x + y * y + z * z)
  }
  const d1 = ux * (px - ax) + uy * (py - ay) + uz * (pz - az)
  const d2 = vx * (px - ax) + vy * (py - ay) + vz * (pz - az)
  if (d1 <= 0 && d2 <= 0) return away(0, 0)
  const d3 = ux * (px - bx) + uy * (py - by) + uz * (pz - bz)
  const d4 = vx * (px - bx) + vy * (py - by) + vz * (pz - bz)
  if (d3 >= 0 && d4 <= d3) return away(1, 0)
  const c = d1 * d4 - d3 * d2
  if (c <= 0 && d1 >= 0 && d3 <= 0) return away(d1 / (d1 - d3 || 1), 0)
  const d5 = ux * (px - cx) + uy * (py - cy) + uz * (pz - cz)
  const d6 = vx * (px - cx) + vy * (py - cy) + vz * (pz - cz)
  if (d6 >= 0 && d5 <= d6) return away(0, 1)
  const b = d5 * d2 - d1 * d6
  if (b <= 0 && d2 >= 0 && d6 <= 0) return away(0, d2 / (d2 - d6 || 1))
  const a = d3 * d6 - d5 * d4
  if (a <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const t = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1)
    return away(1 - t, t)
  }
  const sum = a + b + c || 1
  return away(b / sum, c / sum)
}
