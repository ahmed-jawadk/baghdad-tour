import type { Facade } from '../../kit/facade.ts'
import { rectangle } from '../../kit/outlines.ts'
import { smooth } from '../../kit/stuff.ts'

const BLUE = smooth('#1f6fb5')
const GROUND = smooth('#dcd0ac')
const STONE = smooth('#8b8b88')
const PANEL = { wide: 4.3, foot: 7.95, high: 1.65 } as const

/** A person with a long robe who looks to the right. Metres from the feet. */
const PERSON = [
  ...[-0.2, 0, 0.18, 0, 0.14, 0.62, 0.34, 0.74, 0.33, 0.8, 0.12, 0.78],
  ...[0.1, 0.9, 0.12, 1.08, 0, 1.17, -0.11, 1.07, -0.1, 0.9, -0.19, 0.78, -0.13, 0.55],
] as const
const HORSE = [
  ...[-0.72, 0, -0.62, 0, -0.5, 0.42, 0.28, 0.42, 0.36, 0, 0.46, 0, 0.44, 0.5],
  ...[0.55, 0.85, 0.72, 0.98, 0.86, 0.9, 0.9, 1, 0.66, 1.2, 0.48, 1.16, 0.28, 0.82],
  ...[-0.55, 0.82, -0.76, 0.66, -0.84, 0.3, -0.74, 0.4],
] as const

/** A chariot with two riders, its horses, and people on foot, in a blue frame above the arch. */
export function addRelief(wall: Facade, near: Facade): void {
  const middle = wall.length / 2
  const { wide, foot, high } = PANEL
  const frame = rectangle(middle - wide / 2, foot, middle + wide / 2, foot + high)
  const inner = rectangle(
    middle - wide / 2 + 0.1,
    foot + 0.1,
    middle + wide / 2 - 0.1,
    foot + high - 0.1,
  )
  wall.raised([frame, inner], 0, 0.1, BLUE)
  wall.sheet([inner], GROUND, 0.03)
  const put = (
    shape: readonly number[],
    at: number,
    up: number,
    size: number,
    flip = false,
  ): void => {
    const outline = shape.map((v, i) =>
      i % 2 ? foot + 0.14 + up + v * size : middle + at + v * size * (flip ? -1 : 1),
    )
    // Every figure is a thick silhouette, so that the sun gives it a small shadow.
    near.sheet([outline], STONE, 0.1)
    wall.sheet([outline], STONE, 0.045)
  }
  for (const at of [-1.78, -1.28]) put(PERSON, at, 0, 1.08)
  put(PERSON, 1.75, 0, 1.08, true)
  for (const at of [-0.62, -0.32]) put(PERSON, at, 0.42, 0.82)
  for (const at of [0.62, 0.8]) put(HORSE, at, 0, 1.02)
  put([-0.5, 0, 0.42, 0, 0.42, 0.34, -0.42, 0.5], -0.42, 0.34, 1)
  wall.disc(middle - 0.55, foot + 0.14 + 0.3, 0.3, 0.03, 0.11, STONE)
  wall.disc(middle - 0.55, foot + 0.14 + 0.3, 0.21, 0.11, 0.115, GROUND)
  wall.disc(middle - 0.55, foot + 0.14 + 0.3, 0.07, 0.11, 0.13, STONE)
}
