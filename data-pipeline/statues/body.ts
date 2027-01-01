import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Vec } from './vector.ts'

/** The human body of MakeHuman, released under CC0. See CREDITS.md. */
export const SOURCE = fileURLToPath(new URL('../../data/sources/makehuman/', import.meta.url))
/** Our names of the files, and where they are in the MakeHuman repository. */
export const BODY_FILES: Readonly<Record<string, string>> = {
  'base.obj': '3dobjs/base.obj',
  'default.mhskel': 'rigs/default.mhskel',
  'default_weights.mhw': 'rigs/default_weights.mhw',
}
/** The files count in decimetres. */
const METRE = 0.1

export interface Bone {
  readonly name: string
  readonly parent: string | null
  readonly head: Vec
  readonly tail: Vec
}

/** A person who stands with the arms half raised and looks at the viewer. Corners are in metres, three numbers each. */
export interface Person {
  readonly corners: Float64Array
  /** The skin and both eyes: four corners each. */
  readonly quads: Uint32Array
  readonly bones: readonly Bone[]
  /** For every bone, which corners follow it and how strongly. */
  readonly weights: Readonly<Record<string, readonly (readonly [corner: number, share: number])[]>>
}

interface Rig {
  readonly bones: Record<string, { head: string; tail: string; parent: string | null }>
  readonly joints: Record<string, readonly number[]>
}

const read = (file: string): string => {
  const path = SOURCE + file
  if (!existsSync(path)) throw new Error(`${path} is missing. Run: npm run statues:download`)
  return readFileSync(path, 'utf8')
}

/** Which parts of the file belong to the statue. The rest are helpers for clothes, teeth and eyelashes. */
const PARTS = new Set(['body', 'helper-l-eye', 'helper-r-eye'])

function loadBase(): { corners: Float64Array; quads: Uint32Array } {
  const corners: number[] = []
  const quads: number[] = []
  let wanted = false
  for (const line of read('base.obj').split('\n')) {
    const [kind, ...rest] = line.trim().split(/\s+/)
    if (kind === 'v') corners.push(...rest.map((n) => Number(n) * METRE))
    else if (kind === 'g') wanted = PARTS.has(rest[0] ?? '')
    else if (kind === 'f' && wanted) {
      const [a = 0, b = 0, c = 0, d = c] = rest.map((n) => parseInt(n, 10) - 1)
      quads.push(a, b, c, d)
    }
  }
  return { corners: new Float64Array(corners), quads: new Uint32Array(quads) }
}

/** `shapes` are files below `targets`, without their ending, and how much of each. More than 1 exaggerates it. */
export function person(shapes: Readonly<Record<string, number>>): Person {
  const { corners, quads } = loadBase()
  for (const [name, share] of Object.entries(shapes))
    for (const line of read(`targets/${name}.target`).split('\n')) {
      if (!line || line.startsWith('#')) continue
      const [corner = 0, x = 0, y = 0, z = 0] = line.trim().split(/\s+/).map(Number)
      corners[corner * 3] = (corners[corner * 3] ?? 0) + x * METRE * share
      corners[corner * 3 + 1] = (corners[corner * 3 + 1] ?? 0) + y * METRE * share
      corners[corner * 3 + 2] = (corners[corner * 3 + 2] ?? 0) + z * METRE * share
    }
  const rig = JSON.parse(read('default.mhskel')) as Rig
  /** A joint is the middle of a few corners, so it moves with the shape of the body. */
  const joint = (name: string): Vec => {
    const list = rig.joints[name] ?? []
    const sum = [0, 0, 0]
    for (const corner of list)
      for (let axis = 0; axis < 3; axis++)
        sum[axis] = (sum[axis] ?? 0) + (corners[corner * 3 + axis] ?? 0) / list.length
    return [sum[0] ?? 0, sum[1] ?? 0, sum[2] ?? 0]
  }
  const { weights } = JSON.parse(read('default_weights.mhw')) as {
    weights: Record<string, [number, number][]>
  }
  const bones = Object.entries(rig.bones).map(([name, { head, tail, parent }]) => ({
    ...{ name, parent, head: joint(head), tail: joint(tail) },
  }))
  return { corners, quads, bones, weights }
}
