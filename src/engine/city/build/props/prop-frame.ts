import type { Box, BoxWriter } from '../box-writer.ts'
import { addTurned, type Ring } from '../lathe.ts'
import type { MeshWriter, Rgb, Surface } from '../mesh-writer.ts'
import type { Size } from '../kit/wall-frame.ts'

/** Where the parts of things in the street are collected. */
export interface PropKit {
  /** Round things: lamps, planters, pots. */
  readonly mesh: MeshWriter
  /** Everything with corners. */
  readonly boxes: BoxWriter
}

/** Builds one thing in simple numbers: metres to its right, metres towards its front, and metres above its foot. */
export class PropFrame {
  private readonly c: number
  private readonly s: number
  private readonly kit: PropKit
  private readonly x: number
  private readonly y: number
  private readonly up: number
  private readonly turn: number

  /** `turn` is the direction of its long side, anticlockwise from east. Its front is on the right of that. */
  constructor(kit: PropKit, x: number, y: number, up: number, turn: number) {
    this.kit = kit
    this.x = x
    this.y = y
    this.up = up
    this.turn = turn
    this.c = Math.cos(turn)
    this.s = Math.sin(turn)
  }

  /** Another thing that stands on this one, turned by its own angle. */
  at(right: number, front: number, up: number, turn = 0): PropFrame {
    const [x, y] = this.point(right, front)
    return new PropFrame(this.kit, x, y, this.up + up, this.turn + turn)
  }

  box(
    right: number,
    front: number,
    up: number,
    [length, depth, height]: Size,
    colour: Rgb,
    extras: Pick<Box, 'finish' | 'lean' | 'picture' | 'accent'> & { readonly spin?: number } = {},
  ): void {
    const [x, y] = this.point(right, front)
    const { spin = 0, ...look } = extras
    this.kit.boxes.add({
      ...{ x, y, bottom: this.up + up, length, depth, height },
      ...{ turn: this.turn + spin, colour },
      ...look,
    })
  }

  round(
    right: number,
    front: number,
    up: number,
    outline: readonly Ring[],
    colour: Rgb,
    { sides = 10, surface = 'concrete' }: { sides?: number; surface?: Surface } = {},
  ): void {
    const [x, y] = this.point(right, front)
    addTurned(this.kit.mesh, outline, { x, y, up: this.up + up, sides, colour, surface })
  }

  private point(right: number, front: number): [x: number, y: number] {
    return [this.x + this.c * right + this.s * front, this.y + this.s * right - this.c * front]
  }
}
