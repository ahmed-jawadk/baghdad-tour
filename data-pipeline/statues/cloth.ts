import { blend, type Clay } from './clay.ts'
import { add, cross, dot, length, mix, scale, sub, unit, type Vec } from './vector.ts'

/** How far a place is from the edge of something, in metres. Negative inside. */
export type Region = (x: number, y: number, z: number) => number

export const both =
  (...regions: readonly Region[]): Region =>
  (x, y, z) => {
    let most = -Infinity
    // Every cube asks this, so it makes no lists.
    for (const region of regions) {
      const d = region(x, y, z)
      if (d > most) most = d
    }
    return most
  }
export const either =
  (...regions: readonly Region[]): Region =>
  (x, y, z) => {
    let least = Infinity
    for (const region of regions) {
      const d = region(x, y, z)
      if (d < least) least = d
    }
    return least
  }
export const without =
  (region: Region, hole: Region): Region =>
  (x, y, z) =>
    Math.max(region(x, y, z), -hole(x, y, z))

/** Everything on that side of a flat cut through `at` to which `way` points. */
export const beyond = (at: Vec, way: Vec): Region => {
  const [a, b, c] = unit(way)
  return (x, y, z) => -((x - at[0]) * a + (y - at[1]) * b + (z - at[2]) * c)
}

/** A round bar through several places, thinner or thicker at each one. */
export function bar(points: readonly (readonly [...Vec, thick: number])[]): Region {
  const parts = points.slice(1).map((to, i) => {
    const from = points[i] ?? to
    const way = sub([to[0], to[1], to[2]], [from[0], from[1], from[2]])
    const [[x, y, z, thick], [a, b, c]] = [from, way]
    return { x, y, z, thick, a, b, c, long: dot(way, way) || 1e-9, grow: to[3] - thick }
  })
  return (x, y, z) => {
    let best = Infinity
    for (const part of parts) {
      const u = x - part.x
      const v = y - part.y
      const w = z - part.z
      const t = Math.max(0, Math.min(1, (u * part.a + v * part.b + w * part.c) / part.long))
      const du = u - part.a * t
      const dv = v - part.b * t
      const dw = w - part.c * t
      const away = Math.sqrt(du * du + dv * dv + dw * dw) - part.thick - part.grow * t
      if (away < best) best = away
    }
    return best
  }
}

export const ball = (middle: Vec, [rx, ry, rz]: Vec): Region => {
  const small = Math.min(rx, ry, rz)
  return (x, y, z) => {
    const [a, b, c] = [(x - middle[0]) / rx, (y - middle[1]) / ry, (z - middle[2]) / rz]
    return (Math.sqrt(a * a + b * b + c * c) - 1) * small
  }
}

/** A soft curve through a few places, as many short straight pieces. */
export function curve(points: readonly Vec[], pieces = 10): Vec[] {
  const at = (i: number): Vec => points[Math.max(0, Math.min(points.length - 1, i))] ?? [0, 0, 0]
  const out: Vec[] = []
  for (let i = 0; i + 1 < points.length; i++)
    for (let step = 0; step < pieces; step++) {
      const t = step / pieces
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      out.push(
        [0, 1, 2].map((k) => {
          const [p, q, r, s] = [a, b, c, d].map((v) => v[k as 0]) as [
            number,
            number,
            number,
            number,
          ]
          const [u, v] = [t * t, t * t * t]
          return (
            (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * u + (3 * q - p - 3 * r + s) * v) /
            2
          )
        }) as unknown as Vec,
      )
    }
  out.push(at(points.length - 1))
  return out
}

/** Brings drawn points onto the surface, looking along `way`. */
export function onto(clay: Clay, points: readonly Vec[], way: Vec): Vec[] {
  const step = scale(unit(way), clay.cell * 0.5)
  return points.flatMap((point) => {
    let now = point
    for (let i = 0; i * clay.cell < 1.2; i++) {
      if (clay.at(...now) <= clay.cell * 0.3) return [now]
      now = add(now, step)
    }
    return []
  })
}

/** Puts cloth of a certain thickness over a body, with a clear edge where the region ends. */
export function dress(clay: Clay, body: Clay, thick: number, region: Region, melt = 0): void {
  clay.work((d, x, y, z, i) => {
    const near = (body.field[i] ?? 0) - thick
    if (near > d + 0.1) return d
    return blend(d, Math.max(near, region(x, y, z)), melt)
  })
}

/** A raised seam, a hem or a strand along a line. Negative `high` cuts a groove. */
export function seam(clay: Clay, line: readonly Vec[], wide: number, high: number): void {
  const along = bar(line.map((p) => [p[0], p[1], p[2], 0] as const))
  const [low, top] = boxAround(line, wide * 2 + Math.abs(high))
  clay.work(
    (d, x, y, z) => {
      if (Math.abs(d) > wide * 2) return d
      const away = along(x, y, z) / wide
      return away >= 1 ? d : d - high * (1 - away * away) ** 2
    },
    low,
    top,
  )
}

export function boxAround(points: readonly Vec[], reach: number): [Vec, Vec] {
  const side = (k: 0 | 1 | 2, pick: (...v: number[]) => number, by: number): number =>
    pick(...points.map((p) => p[k])) + by
  return [
    [side(0, Math.min, -reach), side(1, Math.min, -reach), side(2, Math.min, -reach)],
    [side(0, Math.max, reach), side(1, Math.max, reach), side(2, Math.max, reach)],
  ]
}

export interface Panel {
  readonly middle: Vec
  /** Where the panel looks, and which way is up on it. */
  readonly out: Vec
  readonly up: Vec
  readonly wide: number
  readonly high: number
  /** Metres that the lip around it stands out, and that its inside is sunk. */
  readonly lip: number
  readonly deep: number
  /** 1 is an egg with its point down, -1 with its point up. */
  readonly pointed?: number
}

/** The large smooth ovals with a sharp rim that Mohammed Ghani Hikmat cut into the clothes of his figures. */
export function panel(
  clay: Clay,
  { middle, out, up, wide, high, lip, deep, pointed = 0 }: Panel,
): void {
  const front = unit(out)
  const side = unit(cross(up, front))
  const top = cross(front, side)
  const reach = Math.max(wide, high) * 1.3
  const rim = Math.min(wide, high) * 0.13
  // The slope has to come from the surface before this panel, not from the half finished one.
  const before = clay.copy()
  clay.work(
    (d, x, y, z) => {
      if (Math.abs(d) > lip + deep + 0.03) return d
      const from = sub([x, y, z], middle)
      if (dot(from, front) < -Math.min(wide, high)) return d
      const v = dot(from, top) / high
      const u = dot(from, side) / (wide * (1 + pointed * 0.35 * v))
      const round = Math.sqrt(u * u + v * v)
      if (round > 1.25) return d
      const edge = (round - 1) * Math.min(wide, high)
      // Outside, the rim rises slowly. Inside, it falls away at once, and that makes the sharp shadow.
      const fall = Math.max(rim * 0.45, clay.cell * 1.8)
      const raised = edge > 0 ? Math.max(0, 1 - edge / (rim * 1.8)) ** 2 : 1
      const sunk = edge < 0 ? soft(-edge / fall) : 0
      // Where the body turns away from the panel, it fades out.
      const facing = soft((dot(before.slope(x, y, z), front) - 0.05) / 0.3)
      return (
        d - facing * (lip * raised * (1 - sunk) - deep * sunk * (1 - 0.6 * Math.max(0, 1 - round)))
      )
    },
    sub(middle, [reach, reach, reach]),
    add(middle, [reach, reach, reach]),
  )
}

const soft = (t: number): number => {
  const s = Math.max(0, Math.min(1, t))
  return s * s * (3 - 2 * s)
}

/** Soft folds that run along `way`. The region says where, and they fade at its edge. */
export function folds(
  clay: Clay,
  {
    region,
    way,
    every,
    deep,
    sway = 0,
  }: {
    readonly region: Region
    readonly way: Vec
    readonly every: number
    readonly deep: number
    readonly sway?: number
  },
): void {
  const side = unit(cross(way, Math.abs(unit(way)[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]))
  const along = unit(way)
  clay.work((d, x, y, z) => {
    if (Math.abs(d) > deep * 3) return d
    const inside = Math.min(1, Math.max(0, -region(x, y, z) / (every * 1.2)))
    if (inside === 0) return d
    const place: Vec = [x, y, z]
    const across = dot(place, side) + sway * Math.sin(dot(place, along) * 9)
    const wave = Math.cos((across / every) * Math.PI * 2)
    return d - deep * inside * (Math.abs(wave) ** 0.6 * Math.sign(wave) * 0.5 + 0.1)
  })
}

export const distanceOf = (a: Vec, b: Vec): number => length(sub(a, b))
export const halfway = (a: Vec, b: Vec): Vec => mix(a, b, 0.5)

/**
 * Cloth falls straight down from the widest place above it instead of following the body. `lean` is how many metres
 * it comes back in for every metre that it falls.
 */
export function drape(clay: Clay, top: number, lean: number): void {
  const { cell, low, field, size } = clay
  const [nx, ny, nz] = size
  const first = Math.min(ny - 2, Math.round((top - low[1]) / cell))
  for (let k = 0; k < nz; k++)
    for (let j = first; j >= 0; j--)
      for (let i = 0; i < nx; i++) {
        const here = i + nx * (j + ny * k)
        field[here] = Math.min(field[here] ?? 0, (field[here + nx] ?? 0) + cell * lean)
      }
}

/** A number between 0 and 1 that looks random but is always the same for the same place. */
const chance = (i: number, j: number, k: number): number => {
  const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453
  return s - Math.floor(s)
}

/** Soft hills and valleys without a pattern, from -1 to 1, one of them for every whole number. */
function hills(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const [a, b, c] = [soft(x - i), soft(y - j), soft(z - k)]
  let sum = 0
  for (const [di, u] of [[0, 1 - a] as const, [1, a] as const])
    for (const [dj, v] of [[0, 1 - b] as const, [1, b] as const])
      for (const [dk, w] of [[0, 1 - c] as const, [1, c] as const])
        sum += u * v * w * chance(i + di, j + dj, k + dk)
  return sum * 2 - 1
}

export interface Crumple {
  /** Where the folds are. They fade at its edge. */
  readonly region: Region
  /** The direction that the folds run in. */
  readonly way: Vec
  /** Metres from one fold to the next, and how long one is. */
  readonly every: number
  readonly long: number
  readonly deep: number
}

/** Folds as in worn cloth: long ridges that begin and end somewhere, and no two are alike. */
export function crumple(clay: Clay, { region, way, every, long, deep }: Crumple): void {
  const along = unit(way)
  const side = unit(cross(along, Math.abs(along[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]))
  const out = cross(side, along)
  clay.work((d, x, y, z) => {
    if (Math.abs(d) > deep * 4) return d
    const inside = Math.min(1, Math.max(0, -region(x, y, z) / (every * 0.8)))
    if (inside === 0) return d
    const place: Vec = [x, y, z]
    const hill = hills(dot(place, side) / every, dot(place, along) / long, dot(place, out) / every)
    // Ridges are narrow and the valleys between them wide, because cloth folds outwards.
    return d - deep * soft(inside) * (1 - Math.abs(hill) * 2.4)
  })
}

/** One height of a hanging piece of cloth: its middle, and how wide and how deep it is there. */
export type Ring = readonly [up: number, x: number, z: number, wide: number, deep: number]

export interface Pleats {
  readonly count: number
  /** How deep they are, as a share of the width: at the top ring and at the bottom ring. */
  readonly deep: readonly [top: number, bottom: number]
  /** How far they turn around the body on their way down, in radians. */
  readonly turn?: number
}

/**
 * Cloth that hangs free, as a soft shape through a few rings from top to bottom. Its pleats get deeper on the way
 * down, and no two are alike. It ends flat at the first and the last ring.
 */
export function gown(rings: readonly Ring[], { count, deep, turn = 0 }: Pleats): Region {
  const [first, last] = [rings[0], rings.at(-1)]
  if (!first || !last) throw new Error('A gown needs at least one ring')
  const lines = [1, 2, 3, 4].map((k) =>
    curve(
      rings.map((ring): Vec => [ring[0], ring[k as 1 | 2 | 3 | 4], 0]),
      12,
    ),
  )
  const samples = (lines[0] ?? []).map((point, i): Ring => {
    const [x = 0, z = 0, wide = 0, depth = 0] = lines.map((line) => line[i]?.[1])
    return [point[0], x, z, wide, depth]
  })
  return (x, y, z) => {
    const here = Math.max(last[0], Math.min(first[0], y))
    let i = 1
    while (i < samples.length - 1 && (samples[i]?.[0] ?? 0) > here) i++
    const [a, b] = [samples[i - 1] ?? first, samples[i] ?? last]
    const t = Math.max(0, Math.min(1, (a[0] - here) / (a[0] - b[0] || 1e-9)))
    const at = (k: 1 | 2 | 3 | 4): number => a[k] + (b[k] - a[k]) * t
    const [u, v] = [(x - at(1)) / at(3), (z - at(2)) / at(4)]
    const down = (first[0] - here) / (first[0] - last[0] || 1e-9)
    const angle = Math.atan2(v, u) + turn * down
    const wave =
      Math.cos(angle * count + 1.7 * Math.sin(angle * 2 + down)) * 0.65 +
      Math.cos(angle * (count * 0.6 + 1) + 2.1) * 0.35
    const round = Math.sqrt(u * u + v * v) - 1 - wave * (deep[0] + (deep[1] - deep[0]) * down)
    return Math.max(round * Math.min(at(3), at(4)), y - first[0], last[0] - y)
  }
}
