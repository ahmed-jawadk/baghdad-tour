import { longestWall } from '@/shared/outline.ts'
import type { Building } from '@/shared/tile.ts'
import { rgb, type Corner, type Detail, type MeshWriter } from './mesh-writer.ts'

/** Jawad Saleem and Rifat Chadirji, 1961: 50 m long, 10 m high and raised 6 m. See docs/research/landmarks.md. */
const FREEDOM = { name: 'نصب الحرية', raised: 6, slab: 10, thickness: 1.4, pier: 2.2 } as const
const TRAVERTINE = rgb('#e6d6b8')
const NOTHING: Detail = [0, 0, 0, 0]

export const isFreedomMonument = ({ name }: Building): boolean => name?.ar === FREEDOM.name

interface Block {
  /** Middle, and half sizes along the monument and across it. */
  readonly along: number
  readonly across: number
  readonly halfLength: number
  readonly halfDepth: number
  readonly bottom: number
  readonly top: number
}

/**
 * The simple outline of the Freedom Monument: a long slab that floats above the garden on a pier at each end.
 * The bronze figures belong to its real model in Phase 5.
 */
export function addFreedomMonument(mesh: MeshWriter, { rings }: Building): void {
  const outline = rings[0] ?? []
  const { east, north } = longestWall(outline)
  const along: number[] = []
  const across: number[] = []
  for (let i = 0; i + 1 < outline.length; i += 2) {
    const [x, y] = [outline[i] ?? 0, outline[i + 1] ?? 0]
    along.push(x * east + y * north)
    across.push(y * east - x * north)
  }
  const [a0, a1] = [Math.min(...along), Math.max(...along)]
  const [b0, b1] = [Math.min(...across), Math.max(...across)]
  const middle = { along: (a0 + a1) / 2, across: (b0 + b1) / 2 }
  const top = FREEDOM.raised + FREEDOM.slab

  const add = ({ halfLength, halfDepth, bottom, top: high, ...at }: Block): void => {
    const corner = (p: number, q: number, up: number): Corner => {
      const [a, b] = [at.along + p * halfLength, at.across + q * halfDepth]
      return [a * east - b * north, a * north + b * east, up]
    }
    const flat = [NOTHING, NOTHING, NOTHING, NOTHING] as const
    for (const [p, q, r, s] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
    ] as const) {
      const [out, side] = [(p + r) / 2, (q + s) / 2]
      mesh.quad(
        [corner(p, q, bottom), corner(r, s, bottom), corner(r, s, high), corner(p, q, high)],
        [out * east - side * north, out * north + side * east, 0],
        TRAVERTINE,
        'concrete',
        flat,
      )
    }
    for (const [up, order] of [
      [high, [-1, 1]],
      [bottom, [1, -1]],
    ] as const) {
      const [f, g] = order
      mesh.quad(
        [corner(-1, f, up), corner(1, f, up), corner(1, g, up), corner(-1, g, up)],
        [0, 0, up === high ? 1 : -1],
        TRAVERTINE,
        'concrete',
        flat,
      )
    }
  }
  add({
    ...middle,
    halfLength: (a1 - a0) / 2,
    halfDepth: FREEDOM.thickness / 2,
    bottom: FREEDOM.raised,
    top,
  })
  for (const end of [a0 + FREEDOM.pier / 2, a1 - FREEDOM.pier / 2])
    add({
      along: end,
      across: middle.across,
      halfLength: FREEDOM.pier / 2,
      halfDepth: (b1 - b0) / 2,
      bottom: -0.4,
      top: top + 0.02,
    })
}
