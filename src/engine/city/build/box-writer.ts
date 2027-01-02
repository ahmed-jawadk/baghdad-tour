import type { Rgb } from './mesh-writer.ts'

/**
 * Twelve numbers for each box: x, z, length, depth, then bottom, height, turn, colour, then finish, lean, picture and
 * second colour.
 */
export const NUMBERS_PER_BOX = 12

/** What a box is made of. The shader paints each one differently. */
export const FINISHES = [
  'plain',
  'wood',
  'cloth',
  /** A long sign and a small square one, with a picture from the sign sheet. */
  'sign',
  'badge',
  'gate',
  'masonry',
  /** Shines by itself. */
  'glow',
  /** The cover of a book lies on top of the box. */
  'book',
  /** Narrow upright slats of wood. */
  'slats',
  /** A metal panel of small squares that you can look through. Only for railings. */
  'squares',
] as const
/** Masonry with this `picture` is thin brick. Walls of gardens have any number below 1, and large blocks. */
export const THIN_BRICKS = 2
export type Finish = (typeof FINISHES)[number]

export interface Box {
  /** World metres of the middle. */
  readonly x: number
  readonly y: number
  readonly bottom: number
  readonly length: number
  readonly depth: number
  readonly height: number
  /** Radians anticlockwise from east. */
  readonly turn: number
  readonly colour: Rgb
  readonly finish?: Finish
  /** Metres that the front side hangs lower than the back, for awnings and slanted brackets. */
  readonly lean?: number
  /** Number of the picture on a sign. For other finishes, any number that makes this box different from the next. */
  readonly picture?: number
  /** Writing on a sign, stripes on cloth, ornaments on a gate. */
  readonly accent?: Rgb
}

/**
 * Three colour bytes in one number. A 32-bit float keeps whole numbers of up to 24 bits exactly.
 * Every part must be a whole number, otherwise the rest of red would end up in green.
 */
export const packColour = ([red, green, blue]: Rgb): number =>
  Math.round(red) * 65536 + Math.round(green) * 256 + Math.round(blue)

/** Collects boxes that the graphics card draws in one go: water tanks, balconies, signs, gates and bridge piers. */
export class BoxWriter {
  private readonly numbers: number[] = []
  private readonly x0: number
  private readonly y0: number

  constructor(x0: number, y0: number) {
    this.x0 = x0
    this.y0 = y0
  }

  add(box: Box): void {
    const { x, y, bottom, length, depth, height, turn, colour } = box
    const { finish = 'plain', lean = 0, picture = 0, accent = colour } = box
    this.numbers.push(x - this.x0, this.y0 - y, length, depth, bottom, height, turn)
    this.numbers.push(packColour(colour), FINISHES.indexOf(finish), lean, picture)
    this.numbers.push(packColour(accent))
  }

  /** The four walls of every box in world metres: x0, y0, x1, y1, foot and top. */
  get outlines(): number[][] {
    const walls: number[][] = []
    for (let i = 0; i < this.numbers.length; i += NUMBERS_PER_BOX) {
      const [px = 0, pz = 0, length = 0, depth = 0, bottom = 0, height = 0, turn = 0] =
        this.numbers.slice(i, i + NUMBERS_PER_BOX)
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([p = 0, q = 0]) => {
        const [along, across] = [(p * length) / 2, (q * depth) / 2]
        return [px + this.x0 + c * along - s * across, this.y0 - pz + s * along + c * across]
      })
      corners.forEach((corner, k) =>
        walls.push([...corner, ...(corners[(k + 1) % 4] ?? corner), bottom, bottom + height]),
      )
    }
    return walls
  }

  finish(): Float32Array<ArrayBuffer> {
    return new Float32Array(this.numbers)
  }
}
