import { BRICK_WALL, STONE_WALL } from '@/shared/building-look.ts'
import { TILE_PATTERNS, type TilePattern } from '@/engine/city/build/tile-patterns.ts'
import { rgb, type Detail, type Rgb, type Surface } from '@/engine/city/build/mesh-writer.ts'

/** What a part is made of, and how its surface gets the numbers that the shader needs. */
export interface Stuff {
  readonly colour: Rgb
  /** The colour deep inside the hollows of a statue, for example in letters cut into stone. */
  readonly cut?: Rgb
  readonly surface: Surface
  /** `along` and `up` are metres on the surface, `height` is the top of the whole part. */
  readonly detail: (along: number, up: number, height: number) => Detail
}

const NOTHING: Detail = [0, 0, 0, 0]
const walled =
  (kind: number, seed: number) =>
  (along: number, _up: number, height: number): Detail => [along, 0, height, kind + seed]

/** Yellow Baghdad brick with its joints. */
export const brick = (hex: string, seed = 0.3): Stuff => ({
  colour: rgb(hex),
  surface: 'plain',
  detail: walled(BRICK_WALL, seed),
})
/** Large thin slabs of pale stone. */
export const stone = (hex: string, seed = 0.4): Stuff => ({
  colour: rgb(hex),
  surface: 'plain',
  detail: walled(STONE_WALL, seed),
})
/** Concrete or stone in flat layers, with a fine line between two of them and no upright joints. */
export const layered = (hex: string): Stuff => ({
  colour: rgb(hex),
  surface: 'plain',
  // Always the middle of a slab, so the upright joints of a stone wall never appear.
  detail: (_along, _up, height) => [0.15, 0, height, STONE_WALL + 0.4],
})
/** Smooth and without a pattern: plaster, concrete, painted wood. */
export const smooth = (hex: string): Stuff => ({
  colour: rgb(hex),
  surface: 'concrete',
  detail: () => NOTHING,
})
/** Mirrors the sky: gold, glass and water. */
export const polished = (hex: string): Stuff => ({
  colour: rgb(hex),
  surface: 'metal',
  detail: () => NOTHING,
})
export const bronze: Stuff = {
  colour: rgb('#3a3f3c'),
  surface: 'bronze',
  detail: (along, up) => [along, up, 0, 0],
}
/** Brick cut into stars and diamonds, as on the walls of the Abbasid buildings. `size` is one star in metres. */
export const carved = (hex: string, size = 0.7): Stuff => ({
  colour: rgb(hex),
  surface: 'carved',
  detail: (along, up) => [along / size, up / size, 0, 0],
})
/** Brick laid in a zigzag of short raised bars, as on the Abbasid Palace and the old minaret. `size` is one bar in metres. */
export const woven = (hex: string, size = 0.5): Stuff => ({
  colour: rgb(hex),
  surface: 'carved',
  detail: (along, up) => [along / size, up / size, 1, 0],
})
/**
 * Glazed tiles with one of the painted patterns. `size` is the size of one motif in metres. `pale` paints the second
 * colour of a zigzag in cream instead of dark blue.
 */
export const tiles = (pattern: TilePattern, hex: string, size = 1, pale = false): Stuff => ({
  colour: rgb(hex),
  surface: 'tile',
  detail: (along, up) => [along / size, up / size, TILE_PATTERNS.indexOf(pattern), pale ? 1 : 0],
})
/** The same tiles, stretched a little so that a whole number of motifs fits around something with this radius. */
export const closing = (stuff: Stuff, radius: number): Stuff => {
  if (stuff.surface !== 'tile') return stuff
  const around = Math.PI * 2 * radius
  const [motifs] = stuff.detail(around, 0, 0)
  const stretch = Math.max(1, Math.round(motifs)) / motifs
  return { ...stuff, detail: (along, up, height) => stuff.detail(along * stretch, up, height) }
}
/** The border pattern on an upright strip. `middle` is the middle of the strip along the wall, `wide` its width. */
export const upright = (hex: string, middle: number, wide: number): Stuff => ({
  colour: rgb(hex),
  surface: 'tile',
  detail: (along, up) => [
    up / wide,
    (along - middle) / wide + 0.5,
    TILE_PATTERNS.indexOf('border'),
    0,
  ],
})
/** The dial of a clock with this radius, around a middle at (`along`, `up`). */
export const dial = (along: number, up: number, radius: number): Stuff => ({
  colour: rgb('#ffffff'),
  surface: 'clock',
  detail: (x, y) => [(x - along) / radius, (y - up) / radius, 0, 0],
})
