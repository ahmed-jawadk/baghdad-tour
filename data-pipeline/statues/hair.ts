import type { Clay } from './clay.ts'
import { add, dot, scale, sub, type Vec } from './vector.ts'

/** A number between 0 and 1 that looks random but is always the same for the same place. */
const chance = (i: number, j: number, k: number, seed: number): number => {
  const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + seed * 53.3) * 43758.5453
  return s - Math.floor(s)
}

/** Short round curls all over the back and top of a head. `face` is where the person looks. */
export function curls(clay: Clay, middle: Vec, radius: number, up: Vec, face: Vec): void {
  const size = radius * 0.24
  const reach = radius * 1.5
  clay.work(
    (distance, x, y, z) => {
      if (distance > size || distance < -size) return distance
      const from = sub([x, y, z], middle)
      const away = Math.sqrt(dot(from, from))
      // The face stays free, and so does the neck.
      const front = dot(from, face) / radius - 0.5
      const low = -dot(from, up) / radius - 0.42
      const free = Math.max(
        front + Math.max(0, -dot(from, up) / radius) * 0.5,
        low,
        away / radius - 1.35,
      )
      const share = Math.min(1, Math.max(0, -free * 7))
      if (share <= 0) return distance
      const [u, v, w] = [x / size, y / size, z / size]
      const [i0, j0, k0] = [Math.floor(u), Math.floor(v), Math.floor(w)]
      let near = 9
      for (let i = i0 - 1; i <= i0 + 1; i++)
        for (let j = j0 - 1; j <= j0 + 1; j++)
          for (let k = k0 - 1; k <= k0 + 1; k++) {
            const a = i + chance(i, j, k, 1) - u
            const b = j + chance(i, j, k, 2) - v
            const c = k + chance(i, j, k, 3) - w
            near = Math.min(near, a * a + b * b + c * c)
          }
      const curl = Math.sqrt(near)
      // Every curl is a small ring with a dent in its middle.
      const ring = Math.max(0, 1 - (curl / 0.72) ** 2) - 0.5 * Math.max(0, 1 - curl / 0.25)
      return distance - share * size * (0.3 + ring * 0.75)
    },
    add(middle, scale([1, 1, 1], -reach)),
    add(middle, scale([1, 1, 1], reach)),
  )
}
