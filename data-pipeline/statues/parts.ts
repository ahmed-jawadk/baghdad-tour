import type { Person } from './body.ts'
import type { Quads } from './rounder.ts'
import type { Vec } from './vector.ts'

/** The same person in other proportions, before posing. The bones move with the skin. */
export function reshaped(person: Person, change: (place: Vec) => Vec): Person {
  const corners = person.corners.slice()
  for (let i = 0; i < corners.length; i += 3)
    corners.set(change([corners[i] ?? 0, corners[i + 1] ?? 0, corners[i + 2] ?? 0]), i)
  const bones = person.bones.map((b) => ({ ...b, head: change(b.head), tail: change(b.tail) }))
  return { ...person, corners, bones }
}

/** Only the skin that follows certain bones, for example one arm. */
export function cutOut(person: Person, corners: Float64Array, bones: RegExp, least: number): Quads {
  const shares = new Float64Array(corners.length / 3)
  for (const [name, list] of Object.entries(person.weights))
    if (bones.test(name))
      for (const [corner, share] of list) shares[corner] = (shares[corner] ?? 0) + share
  const quads: number[] = []
  for (let i = 0; i < person.quads.length; i += 4) {
    const four = [...person.quads.subarray(i, i + 4)]
    if (four.every((corner) => (shares[corner] ?? 0) >= least)) quads.push(...four)
  }
  return capped({ corners, quads: new Uint32Array(quads) })
}

/** Closes the holes that are left after cutting, with a lid from the rim to its middle. */
function capped({ corners, quads }: Quads): Quads {
  const next = new Map<number, number>()
  const known = new Set<string>()
  for (let i = 0; i < quads.length; i++) known.add(`${quads[i]} ${quads[after(i)]}`)
  for (let i = 0; i < quads.length; i++) {
    const [a = 0, b = 0] = [quads[i], quads[after(i)]]
    if (!known.has(`${b} ${a}`)) next.set(b, a)
  }
  const points = [...corners]
  const faces = [...quads]
  while (next.size > 0) {
    const ring: number[] = []
    let at = next.keys().next().value
    while (at !== undefined && next.has(at)) {
      ring.push(at)
      const step: number | undefined = next.get(at)
      next.delete(at)
      at = step
    }
    const middle = points.length / 3
    for (const axis of [0, 1, 2])
      points.push(
        ring.reduce((sum, corner) => sum + (corners[corner * 3 + axis] ?? 0), 0) / ring.length,
      )
    ring.forEach((corner, i) => {
      faces.push(corner, ring[(i + 1) % ring.length] ?? corner, middle, middle)
    })
  }
  return { corners: new Float64Array(points), quads: new Uint32Array(faces) }
}

const after = (i: number): number => (i % 4 === 3 ? i - 3 : i + 1)

export function together(parts: readonly Quads[]): Quads {
  const corners = new Float64Array(parts.reduce((sum, p) => sum + p.corners.length, 0))
  const quads = new Uint32Array(parts.reduce((sum, p) => sum + p.quads.length, 0))
  let [c, q] = [0, 0]
  for (const part of parts) {
    corners.set(part.corners, c)
    quads.set(
      part.quads.map((corner) => corner + c / 3),
      q,
    )
    c += part.corners.length
    q += part.quads.length
  }
  return { corners, quads }
}

export function shifted({ corners, quads }: Quads, by: Vec, scale = 1): Quads {
  return { corners: corners.map((v, i) => v * scale + (by[(i % 3) as 0] ?? 0)), quads }
}

/** Makes muscles and bones stand out: whatever differs from a very smooth version of the body grows by `share`. */
export function bolder({ corners, quads }: Quads, rounds: number, share: number): Quads {
  const count = corners.length / 3
  let soft = corners
  const near = new Uint16Array(count)
  for (let i = 0; i < quads.length; i++) near[quads[i] ?? 0] = (near[quads[i] ?? 0] ?? 0) + 2
  for (let round = 0; round < rounds; round++) {
    const next = new Float64Array(corners.length)
    for (let i = 0; i < quads.length; i += 4)
      for (let k = 0; k < 4; k++) {
        const a = quads[i + k] ?? 0
        const b = quads[i + ((k + 1) % 4)] ?? 0
        for (let axis = 0; axis < 3; axis++) {
          next[a * 3 + axis] = (next[a * 3 + axis] ?? 0) + (soft[b * 3 + axis] ?? 0)
          next[b * 3 + axis] = (next[b * 3 + axis] ?? 0) + (soft[a * 3 + axis] ?? 0)
        }
      }
    for (let i = 0; i < next.length; i++) {
      const n = near[Math.floor(i / 3)] ?? 0
      next[i] = n ? ((next[i] ?? 0) / n) * 0.5 + (soft[i] ?? 0) * 0.5 : (soft[i] ?? 0)
    }
    soft = next
  }
  return { corners: corners.map((v, i) => v + (v - (soft[i] ?? 0)) * share), quads }
}
