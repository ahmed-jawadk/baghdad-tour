/** Low lamps of parks and squares: a dark post with one or three white balls. */
import { Shaper } from './shaper.ts'
import { smooth, type Stuff } from './stuff.ts'

const POST = smooth('#232427')
const BALL: Stuff = { ...smooth('#fff3d6'), surface: 'glow' }

export function addGardenLamp(
  model: Shaper,
  [right, front]: readonly [number, number],
  high = 3.4,
  balls: 1 | 3 = 3,
): void {
  model.turned(
    [right, front, -0.1],
    [
      [0, 0.17],
      [0.35, 0.15],
      [0.5, 0.06],
      [high - 0.1, 0.045],
    ],
    6,
    POST,
  )
  const places = balls === 1 ? [0] : [-0.42, 0, 0.42]
  if (balls === 3)
    model.rod([right - 0.42, front, high - 0.32], [right + 0.42, front, high - 0.32], 0.03, POST, 4)
  for (const aside of places) {
    const up = high - 0.1 - (aside ? 0.22 : 0)
    model.turned(
      [right + aside, front, up],
      [
        [0, 0.03],
        [0.06, 0.13],
        [0.17, 0.17],
        [0.28, 0.13],
        [0.34, 0.01],
      ],
      8,
      BALL,
    )
  }
}
