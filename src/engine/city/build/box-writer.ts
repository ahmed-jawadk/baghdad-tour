import type { Rgb } from './mesh-writer.ts'

/** Eight numbers for each box: x, z, length, depth, bottom, height, turn, colour. */
export const NUMBERS_PER_BOX = 8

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
}

/**
 * Three colour bytes in one number. A 32-bit float keeps whole numbers of up to 24 bits exactly.
 * Every part must be a whole number, otherwise the rest of red would end up in green.
 */
export const packColour = ([red, green, blue]: Rgb): number =>
  Math.round(red) * 65536 + Math.round(green) * 256 + Math.round(blue)

/** Collects boxes that the graphics card draws in one go: water tanks, stair rooms, balconies and bridge piers. */
export class BoxWriter {
  private readonly numbers: number[] = []
  private readonly x0: number
  private readonly y0: number

  constructor(x0: number, y0: number) {
    this.x0 = x0
    this.y0 = y0
  }

  add({ x, y, bottom, length, depth, height, turn, colour }: Box): void {
    this.numbers.push(x - this.x0, this.y0 - y, length, depth, bottom, height, turn)
    this.numbers.push(packColour(colour))
  }

  finish(): Float32Array<ArrayBuffer> {
    return new Float32Array(this.numbers)
  }
}
