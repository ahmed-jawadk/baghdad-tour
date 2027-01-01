/** Metres to the right of the viewer, up, and towards the viewer. */
export type Vec = readonly [x: number, y: number, z: number]
/** x, y, z, w */
export type Quat = readonly [number, number, number, number]

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s]
export const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const length = (a: Vec): number => Math.sqrt(dot(a, a))
/** The same direction with length 1. Nothing has no direction, and a silent zero would only show as a broken surface. */
export function unit(a: Vec): Vec {
  const long = length(a)
  if (long < 1e-12) throw new Error('A direction needs two different places')
  return scale(a, 1 / long)
}
export const mix = (a: Vec, b: Vec, t: number): Vec => add(a, scale(sub(b, a), t))

export const STILL: Quat = [0, 0, 0, 1]

export const times = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
]

/** A turn around an axis, anticlockwise when the axis points at you. */
export function around(axis: Vec, degrees: number): Quat {
  const half = (degrees * Math.PI) / 360
  const [x, y, z] = scale(unit(axis), Math.sin(half))
  return [x, y, z, Math.cos(half)]
}

export function turned(q: Quat, v: Vec): Vec {
  const axis: Vec = [q[0], q[1], q[2]]
  const t = scale(cross(axis, v), 2)
  return add(add(v, scale(t, q[3])), cross(axis, t))
}

/** The shortest turn that makes `from` point along `to`. */
export function between(from: Vec, to: Vec): Quat {
  const [a, b] = [unit(from), unit(to)]
  const w = 1 + dot(a, b)
  if (w < 1e-6) return around(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]), 180)
  const [x, y, z] = cross(a, b)
  const size = Math.sqrt(x * x + y * y + z * z + w * w)
  return [x / size, y / size, z / size, w / size]
}

/** A turn between two others. */
export function partly(a: Quat, b: Quat, share: number): Quat {
  const same = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1
  const q = a.map((v, i) => v * (1 - share) + (b[i] ?? 0) * same * share)
  const size = Math.hypot(...q) || 1
  return q.map((v) => v / size) as unknown as Quat
}
