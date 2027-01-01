import type { Local, Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

/** A curved surface. It gives a place for every pair of shares from 0 to 1: along it, and across it. */
export type Curved = (along: number, across: number) => Local

export interface ShellOptions {
  /** How many pieces it has in both directions. */
  readonly pieces: readonly [along: number, across: number]
  readonly stuff: Stuff
  /** The side that people see. Seen from there, "across" is a quarter turn to the left of "along" when this is true. */
  readonly left: boolean
}

const minus = (a: Local, b: Local): Local => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const lengthOf = (v: Local): number => Math.hypot(...v)

/** Draws a curved surface with soft light on it, and a pattern that keeps its size in metres. */
export function addShell(
  shaper: Shaper,
  surface: Curved,
  { pieces: [long, wide], stuff, left }: ShellOptions,
): void {
  const near = 0.004
  const inside = (share: number): number => Math.min(1 - near, Math.max(near, share))
  /** Metres from the lower edge, measured in the middle, so that rows of flowers run parallel to both edges. */
  const heightAt = Array.from({ length: wide + 1 }, () => 0)
  const grid = Array.from({ length: wide + 1 }, (_, j) => {
    let metres = 0
    if (j > 0)
      heightAt[j] =
        (heightAt[j - 1] ?? 0) +
        lengthOf(minus(surface(0.5, j / wide), surface(0.5, (j - 1) / wide)))
    return Array.from({ length: long + 1 }, (__, i) => {
      const [u, v] = [i / long, j / wide]
      const place = surface(u, v)
      if (i > 0) metres += lengthOf(minus(place, surface((i - 1) / long, v)))
      const [a, b] = [inside(u), inside(v)]
      const [p, q] = [
        minus(surface(a + near, b), surface(a - near, b)),
        minus(surface(a, b + near), surface(a, b - near)),
      ]
      // Right and front are swapped compared to the map, so this is the other way round than on paper.
      const side = left ? 1 : -1
      const normal = [
        (q[1] * p[2] - q[2] * p[1]) * side,
        (q[2] * p[0] - q[0] * p[2]) * side,
        (q[0] * p[1] - q[1] * p[0]) * side,
      ] as const
      const size = lengthOf(normal) || 1
      return shaper.corner(
        place,
        [normal[0] / size, normal[1] / size, normal[2] / size],
        stuff,
        metres,
        heightAt[j] ?? 0,
        place[2] + 2,
      )
    })
  })
  for (let j = 0; j < wide; j++)
    for (let i = 0; i < long; i++) {
      const [a, b, c, d] = [
        grid[j]?.[i],
        grid[j]?.[i + 1],
        grid[j + 1]?.[i + 1],
        grid[j + 1]?.[i],
      ] as [number, number, number, number]
      if (left) {
        shaper.triangle(a, b, c)
        shaper.triangle(a, c, d)
      } else {
        shaper.triangle(a, c, b)
        shaper.triangle(a, d, c)
      }
    }
}
