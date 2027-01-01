/** A surface made of pieces with four corners. */
export interface Quads {
  readonly corners: Float64Array
  readonly quads: Uint32Array
}

/**
 * Cuts every piece into four and rounds the result, so a body of a few thousand flat pieces becomes smooth. The
 * method is called Catmull-Clark subdivision, and animation films use it too.
 */
export function rounder({ corners, quads }: Quads): Quads {
  const count = corners.length / 3
  const faces = quads.length / 4
  const edges = new Map<number, { readonly id: number; a: number; b: number; faces: number[] }>()
  const edgeOf = (a: number, b: number): number => Math.min(a, b) * count + Math.max(a, b)
  for (let face = 0; face < faces; face++)
    for (let i = 0; i < 4; i++) {
      const [a = 0, b = 0] = [quads[face * 4 + i], quads[face * 4 + ((i + 1) % 4)]]
      const key = edgeOf(a, b)
      const edge = edges.get(key)
      if (edge) edge.faces.push(face)
      else edges.set(key, { id: edges.size, a, b, faces: [face] })
    }
  const [firstFace, firstEdge] = [count, count + faces]
  const out = new Float64Array((count + faces + edges.size) * 3)
  const get = (list: Float64Array, i: number, axis: number): number => list[i * 3 + axis] ?? 0
  for (let face = 0; face < faces; face++)
    for (let axis = 0; axis < 3; axis++) {
      let sum = 0
      for (let i = 0; i < 4; i++) sum += get(corners, quads[face * 4 + i] ?? 0, axis)
      out[(firstFace + face) * 3 + axis] = sum / 4
    }
  // For every old corner: how many pieces meet there, and the sums of their middles and of the edge middles.
  const meets = new Uint16Array(count)
  const open = new Uint8Array(count)
  const sums = new Float64Array(count * 3)
  const rims = new Float64Array(count * 3)
  const lines = new Uint16Array(count)
  for (let face = 0; face < faces; face++)
    for (let i = 0; i < 4; i++) {
      const corner = quads[face * 4 + i] ?? 0
      meets[corner] = (meets[corner] ?? 0) + 1
      for (let axis = 0; axis < 3; axis++)
        sums[corner * 3 + axis] = get(sums, corner, axis) + get(out, firstFace + face, axis)
    }
  for (const { id, a, b, faces: sides } of edges.values()) {
    const rim = sides.length !== 2
    if (rim) open[a] = open[b] = 1
    for (const corner of [a, b]) lines[corner] = (lines[corner] ?? 0) + 1
    for (let axis = 0; axis < 3; axis++) {
      const middle = (get(corners, a, axis) + get(corners, b, axis)) / 2
      const both =
        (get(out, firstFace + (sides[0] ?? 0), axis) +
          get(out, firstFace + (sides[1] ?? 0), axis)) /
        2
      out[(firstEdge + id) * 3 + axis] = rim ? middle : (middle + both) / 2
      for (const corner of [a, b]) rims[corner * 3 + axis] = get(rims, corner, axis) + middle
    }
  }
  for (let corner = 0; corner < count; corner++) {
    const n = meets[corner] ?? 0
    for (let axis = 0; axis < 3; axis++) {
      const old = get(corners, corner, axis)
      const q = get(sums, corner, axis) / (n || 1)
      const r = get(rims, corner, axis) / (lines[corner] || 1)
      out[corner * 3 + axis] = n === 0 || open[corner] ? old : (q + 2 * r + (n - 3) * old) / n
    }
  }
  const next = new Uint32Array(faces * 16)
  for (let face = 0; face < faces; face++)
    for (let i = 0; i < 4; i++) {
      const [before = 0, corner = 0, after = 0] = [3, 0, 1].map(
        (k) => quads[face * 4 + ((i + k) % 4)],
      )
      const edge = (a: number, b: number): number => firstEdge + (edges.get(edgeOf(a, b))?.id ?? 0)
      next.set(
        [corner, edge(corner, after), firstFace + face, edge(before, corner)],
        (face * 4 + i) * 4,
      )
    }
  return { corners: out, quads: next }
}
