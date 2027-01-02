/** The flag of Iraq on a high pole. */
import { FLAG_LETTERS } from '@/content/shop-signs.ts'
import type { BoxWriter } from '@/engine/city/build/box-writer.ts'
import { Facade } from './facade.ts'
import { rectangle } from './outlines.ts'
import { GOLD } from './parts.ts'
import type { Shaper } from './shaper.ts'
import { smooth } from './stuff.ts'

const WHITE = '#f4f2ec'
const STRIPES = [smooth('#1f1f21'), smooth(WHITE), smooth('#c8202f')] as const
const POLE = smooth('#c9ccce')

/** Shares of its length where the cloth bends, and how far it swings to the side there. The middle stays flat for the writing. */
const BENDS = [
  [0, 0],
  [0.12, 0.05],
  [0.9, 0.05],
  [1, -0.06],
] as const

export interface Flag {
  readonly high: number
  /** Metres from the pole to the end of the cloth. It is two thirds as high. */
  readonly long: number
  /** The direction in which the wind carries it, in radians from "right" towards "front". */
  readonly turn: number
}

export function addFlag(
  model: Shaper,
  signs: BoxWriter,
  [right, front]: readonly [number, number],
  { high, long, turn }: Flag,
): void {
  model.turned(
    [right, front, -0.2],
    [
      [0, 0.16],
      [high + 0.2, 0.07],
    ],
    8,
    POLE,
  )
  model.turned(
    [right, front, high],
    [
      [0, 0.02],
      [0.1, 0.13],
      [0.24, 0.02],
    ],
    8,
    GOLD,
  )
  const tall = (long * 2) / 3
  const foot = high - 0.3 - tall
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = ([share, swing]: readonly [number, number]): readonly [number, number] => {
    const [along, aside] = [0.08 + share * long, swing * long]
    return [right + c * along - s * aside, front + s * along + c * aside]
  }
  BENDS.slice(1).forEach((end, i) => {
    const [from, to] = [at(BENDS[i] ?? end), at(end)]
    for (const side of [new Facade(model, from, to), new Facade(model, to, from)]) {
      STRIPES.forEach((stuff, row) =>
        side.sheet(
          [rectangle(0, foot + (row * tall) / 3, side.length, foot + ((row + 1) * tall) / 3)],
          stuff,
          0.01,
        ),
      )
      if (i !== 1) continue
      const wide = side.length * 0.98
      side.sign(signs, {
        ...{ along: side.length / 2, up: foot + tall / 2 - wide * 0.094, out: 0.02, wide },
        ...{ picture: FLAG_LETTERS, board: WHITE, writing: '#0f7a43' },
      })
    }
  })
}
