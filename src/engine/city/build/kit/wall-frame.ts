import type { Box, BoxWriter } from '../box-writer.ts'
import type { Rgb } from '../mesh-writer.ts'
import type { Wall } from '../neighbours.ts'

export type Size = readonly [length: number, depth: number, height: number]
type Extras = Pick<Box, 'finish' | 'lean' | 'picture' | 'accent'>

export const shade = ([r, g, b]: Rgb, by: number): Rgb => [
  Math.min(255, r * by),
  Math.min(255, g * by),
  Math.min(255, b * by),
]

export const pickFrom = <T>(list: readonly [T, ...T[]] | readonly T[], random: () => number): T =>
  list[Math.floor(random() * list.length)] as T

/** Where the parts of a tile are collected. */
export interface KitBoxes {
  /** What you still see from far away. */
  readonly boxes: BoxWriter
  /** Small things that are only drawn close to the camera. */
  readonly fine: BoxWriter
  /** Iron bars. You can look through them, which is slow to draw, so they are kept apart from everything solid. */
  readonly railings: BoxWriter
}

/**
 * Places things on a wall in simple numbers: metres along it, metres in front of it and metres above the street.
 */
export class WallFrame {
  readonly wall: Wall
  private readonly angle: number
  private readonly kit: KitBoxes

  constructor(wall: Wall, kit: KitBoxes) {
    this.wall = wall
    this.angle = Math.atan2(wall.by - wall.ay, wall.bx - wall.ax)
    this.kit = kit
  }

  point(along: number, away: number): [x: number, y: number] {
    const { ax, ay, bx, by, length, out } = this.wall
    return [
      ax + ((bx - ax) * along) / length + out[0] * away,
      ay + ((by - ay) * along) / length + out[1] * away,
    ]
  }

  /** `along` and `away` are the middle of the box. */
  add(along: number, away: number, bottom: number, size: Size, colour: Rgb, extras?: Extras): void {
    this.kit.boxes.add(this.box(along, away, bottom, size, colour, extras))
  }

  addFine(
    along: number,
    away: number,
    bottom: number,
    size: Size,
    colour: Rgb,
    extras?: Extras,
  ): void {
    this.kit.fine.add(this.box(along, away, bottom, size, colour, extras))
  }

  addRailing(along: number, away: number, bottom: number, size: Size, colour: Rgb): void {
    this.kit.railings.add(this.box(along, away, bottom, size, colour))
  }

  /** A box that stands across the wall, such as a small sign that you read while walking along the street. */
  addAcross(
    along: number,
    away: number,
    bottom: number,
    size: Size,
    colour: Rgb,
    extras?: Extras,
  ): void {
    const box = this.box(along, away, bottom, size, colour, extras)
    this.kit.fine.add({ ...box, turn: box.turn + Math.PI / 2 })
  }

  private box(
    along: number,
    away: number,
    bottom: number,
    [length, depth, height]: Size,
    colour: Rgb,
    extras?: Extras,
  ): Box {
    const [x, y] = this.point(along, away)
    return { x, y, bottom, length, depth, height, turn: this.angle, colour, ...extras }
  }
}
