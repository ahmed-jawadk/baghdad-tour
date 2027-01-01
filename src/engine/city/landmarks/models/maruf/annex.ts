import { facadesOf } from '../../kit/facade.ts'
import { rectangle } from '../../kit/outlines.ts'
import { addFinial, addParapet, archedOpening, DARK_ROOM } from '../../kit/parts.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { smooth, stone, tiles } from '../../kit/stuff.ts'

const WALL = stone('#dacdb2', 0.55)
const EDGE = smooth('#dfd3b9')
const ROOF = smooth('#cfc6b4')
const TURQUOISE = tiles('curls', '#4fb0c2', 0.8)
const BAND = tiles('plain', '#2a7c97')
const PLAIN = tiles('plain', '#3f9fb6')
const IRON = smooth('#33322f')

const HIGH = 6
/** The dome stands where the map has a shape that a computer found, near the front right corner seen from behind. */
const CUPOLA = { right: -11.3, front: -51, radius: 3, drum: 3.1, high: 3.5 } as const

/** The small square building behind the mosque, with a turquoise dome on a round drum. */
export function addAnnex(model: Shaper, ring: readonly number[]): void {
  model.plate([ring], HIGH, ROOF)
  for (const wall of facadesOf(model, ring)) {
    const windows = [0.3, 0.7].map((share) => ({
      ...{ middle: wall.length * share, width: 0.8, foot: 2.9, spring: 3.9, top: 4.5 },
    }))
    wall.wall(
      rectangle(0, -0.4, wall.length, HIGH),
      windows.map((window) => archedOpening(window, 0.25, EDGE, DARK_ROOM)),
      WALL,
    )
    addParapet(wall, HIGH - 0.15, 0.45, EDGE, 0.1)
  }
  const { right, front, radius, drum, high } = CUPOLA
  const part = (up: number, outline: readonly (readonly [number, number])[], stuff = TURQUOISE) =>
    model.turned([right, front, HIGH + up], outline, 32, stuff)
  part(
    -0.1,
    [
      [0, radius],
      [0.7, radius],
    ],
    PLAIN,
  )
  part(
    0.6,
    [
      [0, radius],
      [0.62, radius],
    ],
    BAND,
  )
  part(1.2, [
    [0, radius],
    [drum - 1.2, radius + 0.06],
  ])
  part(
    drum,
    [
      [0, radius + 0.1],
      [0.5, radius + 0.08],
    ],
    BAND,
  )
  part(drum + 0.5, [
    [0, radius],
    [high * 0.25, radius * 0.95],
    [high * 0.5, radius * 0.77],
    [high * 0.72, radius * 0.5],
    [high * 0.88, radius * 0.24],
    [high, 0.02],
  ])
  addFinial(model, [right, front, HIGH + drum + high + 0.4], 1.1, IRON)
}
