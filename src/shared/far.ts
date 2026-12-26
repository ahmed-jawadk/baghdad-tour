/**
 * The far city: every building as one simple box, in squares of 2048 × 2048 m.
 * From more than a kilometre away nobody can see the difference, and a box needs only 11 bytes.
 *
 * All first values are stored together, then all second values, and so on. Similar numbers next to each other pack better.
 */
import { TILE_SIZE, type Coordinates } from './tile.ts'

export const FAR_FORMAT_VERSION = 2
export const TILES_PER_CHUNK = 8
export const CHUNK_SIZE = TILE_SIZE * TILES_PER_CHUNK
const TILE_COUNT = TILES_PER_CHUNK ** 2

const POSITION_STEP = CHUNK_SIZE / 65535
const SIZE_STEP = 0.1
/** Whole metres reach 255 m in one byte. The Central Bank tower is 170 m high. */
const HEIGHT_STEP = 1
const TURN_STEP = Math.PI / 256

/** Eight numbers for each box on the graphics card. See buildFar. */
export const NUMBERS_PER_FAR_BOX = 8

export interface FarBox {
  /** Middle of the box in world metres. */
  readonly x: number
  readonly y: number
  readonly length: number
  readonly depth: number
  /** Direction of the length, in radians anticlockwise from east, from 0 up to half a turn. */
  readonly turn: number
  readonly height: number
  /** Positions in ROOF_COLOURS and WALL_COLOURS. */
  readonly roof: number
  readonly wall: number
}

export interface FarChunk {
  readonly cx: number
  readonly cy: number
  /** One list for each of the 8 × 8 tiles, so a tile can disappear when its detailed version is ready. */
  readonly tiles: readonly (readonly FarBox[])[]
}

export const chunkIndex = (tile: number): number => Math.floor(tile / TILES_PER_CHUNK)
/** Position of a tile inside its chunk, row by row from the south-west. */
export const tileInChunk = (tx: number, ty: number): number =>
  (ty - chunkIndex(ty) * TILES_PER_CHUNK) * TILES_PER_CHUNK + tx - chunkIndex(tx) * TILES_PER_CHUNK

/** The box around an outline, turned the same way as its longest wall. */
export function boxAround(
  outline: Coordinates,
): Pick<FarBox, 'x' | 'y' | 'length' | 'depth' | 'turn'> {
  let [longest, east, north] = [0, 1, 0]
  for (let i = 0; i < outline.length; i += 2) {
    const next = (i + 2) % outline.length
    const dx = (outline[next] ?? 0) - (outline[i] ?? 0)
    const dy = (outline[next + 1] ?? 0) - (outline[i + 1] ?? 0)
    const wall = Math.hypot(dx, dy)
    if (wall > longest) [longest, east, north] = [wall, dx / wall, dy / wall]
  }
  let [a0, a1, b0, b1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (let i = 0; i < outline.length; i += 2) {
    const [x, y] = [outline[i] ?? 0, outline[i + 1] ?? 0]
    const [a, b] = [x * east + y * north, y * east - x * north]
    ;[a0, a1, b0, b1] = [Math.min(a0, a), Math.max(a1, a), Math.min(b0, b), Math.max(b1, b)]
  }
  const [a, b] = [(a0 + a1) / 2, (b0 + b1) / 2]
  const turn = Math.atan2(north, east)
  return {
    x: a * east - b * north,
    y: a * north + b * east,
    length: a1 - a0,
    depth: b1 - b0,
    turn: ((turn % Math.PI) + Math.PI) % Math.PI,
  }
}

/** Four numbers of two bytes (x, y, length, depth) and three of one byte (turn, colours, height). */
const BYTES_PER_BOX = 11
const HEADER = 5 + TILE_COUNT * 2
const limit = (value: number, most: number): number =>
  Math.max(0, Math.min(most, Math.round(value)))

export function encodeFar({ cx, cy, tiles }: FarChunk): Uint8Array<ArrayBuffer> {
  const boxes = tiles.flat()
  const n = boxes.length
  const out = new Uint8Array(HEADER + n * BYTES_PER_BOX)
  const view = new DataView(out.buffer)
  out[0] = FAR_FORMAT_VERSION
  view.setInt16(1, cx, true)
  view.setInt16(3, cy, true)
  for (let i = 0; i < TILE_COUNT; i++) view.setUint16(5 + i * 2, tiles[i]?.length ?? 0, true)

  let start = HEADER
  const narrow = (value: (box: FarBox) => number): void => {
    boxes.forEach((box, i) => (out[start + i] = limit(value(box), 255)))
    start += n
  }
  const wide = (value: (box: FarBox) => number): void => {
    narrow((box) => limit(value(box), 65535) & 255)
    narrow((box) => limit(value(box), 65535) >> 8)
  }
  wide((b) => (b.x - cx * CHUNK_SIZE) / POSITION_STEP)
  wide((b) => (b.y - cy * CHUNK_SIZE) / POSITION_STEP)
  wide((b) => b.length / SIZE_STEP)
  wide((b) => b.depth / SIZE_STEP)
  narrow((b) => Math.round(b.turn / TURN_STEP) % 256)
  narrow((b) => b.roof * 16 + b.wall)
  narrow((b) => b.height / HEIGHT_STEP)
  return out
}

export function decodeFar(bytes: Uint8Array): FarChunk {
  if (bytes[0] !== FAR_FORMAT_VERSION)
    throw new Error(`Far city format ${bytes[0]} is not supported`)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const [cx, cy] = [view.getInt16(1, true), view.getInt16(3, true)]
  const counts = Array.from({ length: TILE_COUNT }, (_, i) => view.getUint16(5 + i * 2, true))
  const n = counts.reduce((sum, count) => sum + count, 0)
  if (bytes.length !== HEADER + n * BYTES_PER_BOX)
    throw new Error('Far city data has the wrong length')
  const byte = (column: number, i: number): number => bytes[HEADER + column * n + i] ?? 0
  const wide = (column: number, i: number): number => byte(column, i) + byte(column + 1, i) * 256
  let next = 0
  const tiles = counts.map((count) =>
    Array.from({ length: count }, (): FarBox => {
      const i = next++
      return {
        x: cx * CHUNK_SIZE + wide(0, i) * POSITION_STEP,
        y: cy * CHUNK_SIZE + wide(2, i) * POSITION_STEP,
        length: wide(4, i) * SIZE_STEP,
        depth: wide(6, i) * SIZE_STEP,
        turn: byte(8, i) * TURN_STEP,
        roof: byte(9, i) >> 4,
        wall: byte(9, i) & 15,
        height: byte(10, i) * HEIGHT_STEP,
      }
    }),
  )
  return { cx, cy, tiles }
}
