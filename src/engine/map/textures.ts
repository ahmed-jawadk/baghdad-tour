import { seededRandom } from '@/shared/random.ts'

const SIZE = 512

/** Smooth random values that repeat without a visible seam. `stretch` makes the spots wider than high. */
function noise(
  cells: number,
  stretch: number,
  random: () => number,
): (x: number, y: number) => number {
  const columns = Math.max(1, Math.round(cells / stretch))
  const values = Array.from({ length: cells * columns }, random)
  const smooth = (t: number): number => t * t * (3 - 2 * t)
  const value = (cx: number, cy: number): number =>
    values[(cy % cells) * columns + (cx % columns)] ?? 0
  return (x, y) => {
    const [u, v] = [(x / SIZE) * columns, (y / SIZE) * cells]
    const [cx, cy] = [Math.floor(u), Math.floor(v)]
    const [tx, ty] = [smooth(u - cx), smooth(v - cy)]
    const top = value(cx, cy) * (1 - tx) + value(cx + 1, cy) * tx
    const bottom = value(cx, cy + 1) * (1 - tx) + value(cx + 1, cy + 1) * tx
    return top * (1 - ty) + bottom * ty
  }
}

export interface TextureOptions {
  /** How many spots fit in one repeat, from large to small, and how strong each size is. */
  readonly layers: readonly (readonly [cells: number, weight: number])[]
  readonly stretch: number
  /** Strongest darkening or lightening, from 0 to 1. */
  readonly strength: number
  readonly metresPerPixel: number
}

/** A see-through pattern of light and dark spots that takes away the flat, printed look. */
export function makeTexture(
  context: CanvasRenderingContext2D,
  { layers, stretch, strength, metresPerPixel }: TextureOptions,
): CanvasPattern | null {
  const random = seededRandom(7)
  const parts = layers.map(([cells, weight]) => ({ at: noise(cells, stretch, random), weight }))
  const total = layers.reduce((sum, [, weight]) => sum + weight, 0)
  const image = new ImageData(SIZE, SIZE)
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const sum = parts.reduce((s, part) => s + part.at(x, y) * part.weight, 0) / total
      const light = (sum - 0.5) * 2
      const i = (y * SIZE + x) * 4
      image.data.set(light > 0 ? [255, 244, 222] : [44, 34, 24], i)
      image.data[i + 3] = Math.abs(light) * strength * 255
    }
  }
  const canvas = new OffscreenCanvas(SIZE, SIZE)
  canvas.getContext('2d')?.putImageData(image, 0, 0)
  const pattern = context.createPattern(canvas, 'repeat')
  pattern?.setTransform(new DOMMatrix().scale(metresPerPixel))
  return pattern
}
