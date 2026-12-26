import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from 'three/webgpu'
import { seededRandom } from '@/shared/random.ts'

const SIZE = 256

const smooth = (t: number): number => t * t * (3 - 2 * t)

/** Adds soft random hills that repeat without a visible edge. */
function addHills(out: Float32Array, cells: number, strength: number, random: () => number): void {
  const values = Float32Array.from({ length: cells * cells }, () => random() * strength)
  for (let y = 0; y < SIZE; y++) {
    const down = (y / SIZE) * cells
    const row = Math.floor(down)
    const ty = smooth(down - row)
    const [upper, lower] = [row * cells, ((row + 1) % cells) * cells]
    for (let x = 0; x < SIZE; x++) {
      const right = (x / SIZE) * cells
      const column = Math.floor(right)
      const next = (column + 1) % cells
      const tx = smooth(right - column)
      const top = (values[upper + column] ?? 0) * (1 - tx) + (values[upper + next] ?? 0) * tx
      const bottom = (values[lower + column] ?? 0) * (1 - tx) + (values[lower + next] ?? 0) * tx
      out[y * SIZE + x] = (out[y * SIZE + x] ?? 0) + top * (1 - ty) + bottom * ty
    }
  }
}

/** Hills of several sizes on top of each other. Every layer is twice as fine and half as strong. */
function layered(first: number, layers: number, seed: number): Float32Array {
  const random = seededRandom(seed)
  const total = 2 - 0.5 ** (layers - 1)
  const out = new Float32Array(SIZE * SIZE)
  for (let i = 0; i < layers; i++) addHills(out, first * 2 ** i, 0.5 ** i / total, random)
  return out
}

/**
 * One small picture of random patterns, made when the game starts, so there is nothing to download.
 * Red: large soft patches. Green: fine grain. Blue and alpha: the slope of small waves, to the east and to the south.
 */
export function createNoise(): DataTexture {
  const patches = layered(4, 6, 11)
  const grain = layered(32, 3, 23)
  const waves = layered(8, 4, 37)
  const data = new Uint8Array(SIZE * SIZE * 4)
  const wave = (x: number, y: number): number =>
    waves[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)] ?? 0
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x
      const slope = (a: number, b: number): number =>
        Math.max(0, Math.min(255, 128 + (a - b) * 1600))
      data[i * 4] = Math.max(0, Math.min(255, ((patches[i] ?? 0) - 0.5) * 420 + 128))
      data[i * 4 + 1] = Math.max(0, Math.min(255, ((grain[i] ?? 0) - 0.5) * 380 + 128))
      data[i * 4 + 2] = slope(wave(x + 1, y), wave(x - 1, y))
      data[i * 4 + 3] = slope(wave(x, y + 1), wave(x, y - 1))
    }
  }
  const texture = new DataTexture(data, SIZE, SIZE, RGBAFormat, UnsignedByteType)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
