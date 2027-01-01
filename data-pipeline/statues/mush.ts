import type { Quads } from './rounder.ts'
import { add, cross, dot, scale, sub, unit, type Vec } from './vector.ts'

const at = (list: Float64Array, i: number): Vec => [
  list[i * 3] ?? 0,
  list[i * 3 + 1] ?? 0,
  list[i * 3 + 2] ?? 0,
]

/** Which corners are joined to which. */
function neighbours({ corners, quads }: Quads): number[][] {
  const sets = Array.from({ length: corners.length / 3 }, () => new Set<number>())
  for (let i = 0; i < quads.length; i++) {
    const [a = 0, b = 0] = [quads[i], quads[i % 4 === 3 ? i - 3 : i + 1]]
    if (a === b) continue
    sets[a]?.add(b)
    sets[b]?.add(a)
  }
  return sets.map((set) => [...set])
}

/** Every corner moves towards the middle of its neighbours, a few times. */
export function softened(
  corners: Float64Array,
  near: readonly number[][],
  rounds: number,
): Float64Array {
  let now = corners
  for (let round = 0; round < rounds; round++) {
    const next = now.slice()
    near.forEach((list, i) => {
      if (list.length === 0) return
      for (let axis = 0; axis < 3; axis++) {
        let sum = 0
        for (const other of list) sum += now[other * 3 + axis] ?? 0
        next[i * 3 + axis] = (sum / list.length + (now[i * 3 + axis] ?? 0)) / 2
      }
    })
    now = next
  }
  return now
}

/** Three directions that turn with the skin around one corner. */
function frames(
  corners: Float64Array,
  { quads }: Quads,
  near: readonly number[][],
): ([Vec, Vec, Vec] | null)[] {
  const normals = Array.from({ length: near.length }, (): Vec => [0, 0, 0])
  for (let i = 0; i < quads.length; i += 4) {
    const [a = 0, b = 0, c = 0, d = 0] = quads.subarray(i, i + 4)
    const n = cross(sub(at(corners, c), at(corners, a)), sub(at(corners, d), at(corners, b)))
    for (const corner of [a, b, c, d]) normals[corner] = add(normals[corner] ?? [0, 0, 0], n)
  }
  return normals.map((n, i) => {
    // Helper points of the file belong to no surface.
    if (near[i]?.length === 0) return null
    const up = unit(n)
    const edge = sub(at(corners, near[i]?.[0] ?? i), at(corners, i))
    const side = unit(sub(edge, scale(up, dot(edge, up))))
    return [up, side, cross(up, side)]
  })
}

/**
 * Repairs the folds and bulges of a bent body: the posed skin is made very smooth, and then the muscles of the
 * standing person are put back on top. Film studios call this delta mush (Mancewicz and others, 2014).
 */
export function mushed(rest: Quads, posed: Float64Array, rounds: number): Float64Array {
  const near = neighbours(rest)
  const [softRest, softPosed] = [
    softened(rest.corners, near, rounds),
    softened(posed, near, rounds),
  ]
  const [before, after] = [frames(softRest, rest, near), frames(softPosed, rest, near)]
  const out = posed.slice()
  near.forEach((list, i) => {
    const [old, now] = [before[i], after[i]]
    if (list.length === 0 || !old || !now) return
    const delta = sub(at(rest.corners, i), at(softRest, i))
    let place = at(softPosed, i)
    old.forEach((way, k) => {
      place = add(place, scale(now[k] ?? way, dot(delta, way)))
    })
    out.set(place, i * 3)
  })
  return out
}
