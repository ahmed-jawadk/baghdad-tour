/**
 * A statue as a small file. The places are whole numbers inside the box around it, and every number is stored as the
 * difference to the one before, because small numbers pack better. Corners are in the order in which triangles use
 * them, so most triangles only need the last few.
 */
export const STATUE_FORMAT_VERSION = 1

/** A surface: metres to the right, up and towards the viewer for every corner. */
export interface Skin {
  readonly position: ArrayLike<number>
  readonly normal: ArrayLike<number>
  readonly index: ArrayLike<number>
  /** How deep every corner lies in a hollow, from 0 in the open to 1. Dirt stays there, and the sky can't reach it. */
  readonly hollow?: ArrayLike<number>
}

const HEADER = 36
const STEPS = 65535
const BYTES_PER_CORNER = 10
const BYTES_PER_INDEX = 3

/** Small numbers below and above zero become small numbers above zero. */
const folded = (value: number): number => (value < 0 ? -value * 2 - 1 : value * 2)
const unfolded = (value: number): number => (value % 2 ? -(value + 1) / 2 : value / 2)

export function encodeStatue({ position, normal, index, hollow }: Skin): Uint8Array<ArrayBuffer> {
  const order = new Map<number, number>()
  for (let i = 0; i < index.length; i++) {
    const corner = index[i] ?? 0
    if (!order.has(corner)) order.set(corner, order.size)
  }
  const corners = [...order.keys()]
  const count = corners.length
  const out = new Uint8Array(HEADER + count * BYTES_PER_CORNER + index.length * BYTES_PER_INDEX)
  const view = new DataView(out.buffer)
  view.setUint32(0, STATUE_FORMAT_VERSION, true)
  view.setUint32(4, count, true)
  view.setUint32(8, index.length, true)
  let at = HEADER
  for (let axis = 0; axis < 3; axis++) {
    const values = corners.map((corner) => position[corner * 3 + axis] ?? 0)
    const low = values.reduce((least, v) => Math.min(least, v), Infinity)
    const size = values.reduce((most, v) => Math.max(most, v), -Infinity) - low || 1
    view.setFloat32(12 + axis * 4, low, true)
    view.setFloat32(24 + axis * 4, size, true)
    let before = 0
    values.forEach((value, i) => {
      const now = Math.round(((value - low) / size) * STEPS)
      // Differences go around like a clock, so they always fit in two bytes.
      const step = ((now - before + STEPS + 1 + 32768) % 65536) - 32768
      const packed = folded(step) & STEPS
      out[at + i] = packed & 255
      out[at + count + i] = packed >> 8
      before = now
    })
    at += count * 2
  }
  for (let axis = 0; axis < 3; axis++) {
    corners.forEach((corner, i) =>
      view.setInt8(at + i, Math.round((normal[corner * 3 + axis] ?? 0) * 127)),
    )
    at += count
  }
  corners.forEach((corner, i) => (out[at + i] = Math.round((hollow?.[corner] ?? 0) * 255)))
  at += count
  let highest = 0
  for (let i = 0; i < index.length; i++) {
    const corner = order.get(index[i] ?? 0) ?? 0
    const back = highest - corner
    if (corner === highest) highest++
    for (let byte = 0; byte < BYTES_PER_INDEX; byte++)
      out[at + byte * index.length + i] = (back >> (byte * 8)) & 255
  }
  return out
}

export function decodeStatue(bytes: Uint8Array): Skin {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const version = view.getUint32(0, true)
  if (version !== STATUE_FORMAT_VERSION)
    throw new Error(`Statue format ${version} is not supported`)
  const [count, length] = [view.getUint32(4, true), view.getUint32(8, true)]
  if (bytes.length !== HEADER + count * BYTES_PER_CORNER + length * BYTES_PER_INDEX)
    throw new Error('Statue data has the wrong length')
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  const index = new Uint32Array(length)
  let at = HEADER
  for (let axis = 0; axis < 3; axis++) {
    const [low, size] = [view.getFloat32(12 + axis * 4, true), view.getFloat32(24 + axis * 4, true)]
    let now = 0
    for (let i = 0; i < count; i++) {
      now = (now + unfolded((bytes[at + i] ?? 0) + (bytes[at + count + i] ?? 0) * 256)) & STEPS
      position[i * 3 + axis] = low + (now / STEPS) * size
    }
    at += count * 2
  }
  for (let axis = 0; axis < 3; axis++) {
    for (let i = 0; i < count; i++) normal[i * 3 + axis] = view.getInt8(at + i) / 127
    at += count
  }
  const hollow = Float32Array.from({ length: count }, (_, i) => (bytes[at + i] ?? 0) / 255)
  at += count
  let highest = 0
  for (let i = 0; i < length; i++) {
    const back =
      (bytes[at + i] ?? 0) +
      (bytes[at + length + i] ?? 0) * 256 +
      (bytes[at + length * 2 + i] ?? 0) * 65536
    index[i] = highest - back
    if (back === 0) highest++
  }
  return { position, normal, index, hollow }
}
