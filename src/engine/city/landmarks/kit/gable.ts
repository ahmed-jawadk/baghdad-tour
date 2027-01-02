/** Roofs with two slopes, as on churches. */
import type { Local, Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

export interface Gable {
  /** From left to right, and from back to front. The ridge runs from back to front. */
  readonly wide: readonly [left: number, right: number]
  readonly deep: readonly [back: number, front: number]
  readonly foot: number
  readonly eaves: number
  readonly ridge: number
  readonly wall: Stuff
  readonly roof: Stuff
  /** A raised line along both slopes of the front and the back. */
  readonly trim: Stuff
}

const TRIM = { wide: 0.32, out: 0.22 } as const

/** A house under one roof. Turn the shaper by a quarter for a ridge from left to right. */
export function addGable(model: Shaper, gable: Gable): void {
  const { wide, deep, foot, eaves, ridge, wall, roof, trim } = gable
  const [[l, r], [b, f]] = [wide, deep]
  const m = (l + r) / 2
  model.face(
    [
      [l, b, foot],
      [l, f, foot],
      [l, f, eaves],
      [l, b, eaves],
    ],
    wall,
  )
  model.face(
    [
      [r, f, foot],
      [r, b, foot],
      [r, b, eaves],
      [r, f, eaves],
    ],
    wall,
  )
  const over = TRIM.out
  model.face(
    [
      [l, b - over, eaves],
      [l, f + over, eaves],
      [m, f + over, ridge],
      [m, b - over, ridge],
    ],
    roof,
  )
  model.face(
    [
      [r, f + over, eaves],
      [r, b - over, eaves],
      [m, b - over, ridge],
      [m, f + over, ridge],
    ],
    roof,
  )
  for (const [place, way] of [
    [f, 1],
    [b, -1],
  ] as const) {
    const [from, to] = way > 0 ? [l, r] : [r, l]
    model.face(
      [
        [from, place, foot],
        [to, place, foot],
        [to, place, eaves],
        [m, place, ridge],
        [from, place, eaves],
      ],
      wall,
      ridge,
    )
    const out = place + way * over
    for (const [low, high] of [
      [
        [from, eaves],
        [m, ridge],
      ],
      [
        [m, ridge],
        [to, eaves],
      ],
    ] as const) {
      const at = ([right, up]: readonly [number, number], drop: number, where: number): Local => [
        right,
        where,
        up - drop,
      ]
      model.face(
        [at(low, TRIM.wide, out), at(high, TRIM.wide, out), at(high, 0, out), at(low, 0, out)],
        trim,
      )
      model.face(
        [
          at(low, TRIM.wide, place),
          at(high, TRIM.wide, place),
          at(high, TRIM.wide, out),
          at(low, TRIM.wide, out),
        ],
        trim,
      )
    }
  }
}
