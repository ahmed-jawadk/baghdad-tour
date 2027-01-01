import { facadesOf } from '../../kit/facade.ts'
import { rectangle } from '../../kit/outlines.ts'
import { archedOpening, DARK_ROOM } from '../../kit/parts.ts'
import type { Local, Shaper } from '../../kit/shaper.ts'
import { addShell, type Curved } from '../../kit/shell.ts'
import { smooth, stone, tiles } from '../../kit/stuff.ts'
import { crestAt, ringAt, RIM, rimAt, roofAt, WALLS } from './sizes.ts'

const WHITE = smooth('#e9e6df')
const SOFFIT = smooth('#d8c9a8')
const STONE = stone('#d6c8ab')
const SIDE = stone('#c6b595', 0.6)
const CREST = tiles('plain', '#48294f')
const TURQUOISE = tiles('plain', '#3fa9bd')
const EDGE = tiles('plain', '#2c8fae')
const FLOWERS = tiles('curls', '#4aa9c2', 2.3)
const CURLS = tiles('curls', '#5ab6ca', 1.3)

/** How far a wing bulges out between its two edges, in metres. */
const BULGE = 1.25
const PIECES = 44
/** The rows of a wing from its lower edge up to the dark one, as shares of the way. */
const ROWS = [
  { from: 0, to: 0.08, pieces: 1, stuff: EDGE },
  { from: 0.08, to: 0.28, pieces: 2, stuff: FLOWERS },
  { from: 0.28, to: 1, pieces: 6, stuff: CURLS },
] as const

const mix = (a: Local, b: Local, share: number, lift = 0): Local => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
  a[2] + (b[2] - a[2]) * share + lift,
]

/** The eye: a white roof between two blue wings that reach far over the walls below them. */
export function addHall(model: Shaper): void {
  for (const side of [1, -1]) {
    const wing: Curved = (along, up) =>
      mix(rimAt(along, side), crestAt(along, side), up, Math.sin(up * Math.PI) * BULGE)
    for (const { from, to, pieces, stuff } of ROWS)
      addShell(model, (along, up) => wing(along, from + (to - from) * up), {
        ...{ pieces: [PIECES, pieces], stuff, left: side > 0 },
      })
    addCrest(model, side)
    // Beside the gable, a plain piece closes the wing.
    const cheek: Curved = (up, out) => {
      const [right, front, high] = wing(0, up)
      return [side * 2 + (right - side * 2) * out, front, high]
    }
    addShell(model, cheek, { pieces: [9, 1], stuff: TURQUOISE, left: side < 0 })
  }
  const roof: Curved = (along, across) => roofAt(along, across * 2 - 1)
  addShell(model, roof, { pieces: [PIECES, 10], stuff: WHITE, left: false })
  // At the back, the white roof runs down between the wings to their lower edge.
  const chute: Curved = (down, across) =>
    mix(roofAt(1, across * 2 - 1), mix(rimAt(1, -1), rimAt(1, 1), across), down)
  addShell(model, chute, { pieces: [6, 6], stuff: WHITE, left: false })
  addUnderside(model)
  addWalls(model)
}

/** A raised band of dark tiles. */
function addCrest(model: Shaper, side: number): void {
  const beside = (along: number, out: number, up: number): Local => {
    const [crest, rim] = [crestAt(along, side), rimAt(along, side)]
    const [dx, dy] = [rim[0] - crest[0], rim[1] - crest[1]]
    const long = Math.hypot(dx, dy) || 1
    return [crest[0] + (dx / long) * out, crest[1] + (dy / long) * out, crest[2] + up]
  }
  const strip = (
    from: readonly [number, number],
    to: readonly [number, number],
    left: boolean,
  ): void =>
    addShell(
      model,
      (along, across) =>
        beside(along, from[0] + (to[0] - from[0]) * across, from[1] + (to[1] - from[1]) * across),
      { pieces: [PIECES, 1], stuff: CREST, left },
    )
  strip([-0.35, 0.22], [0.35, 0.2], side < 0)
  strip([0.35, -0.5], [0.35, 0.2], side > 0)
  strip([-0.35, -0.2], [-0.35, 0.22], side < 0)
}

/** The edge of the wings, and their pale underside back to the walls. */
function addUnderside(model: Shaper): void {
  const [outer, inner] = [ringAt(1), ringAt(WALLS.share)]
  const low = RIM.up - RIM.thick
  model.prism([outer], low, RIM.up, EDGE)
  for (let i = 0; i < outer.length; i += 2) {
    const place = (ring: readonly number[], k: number, up: number): Local => [
      ring[k % ring.length] ?? 0,
      ring[(k + 1) % ring.length] ?? 0,
      up,
    ]
    model.face(
      [
        place(inner, i, WALLS.high),
        place(inner, i + 2, WALLS.high),
        place(outer, i + 2, low),
        place(outer, i, low),
      ],
      SOFFIT,
    )
  }
}

/** Slabs of pale stone, with a narrow pointed window in every second one. */
function addWalls(model: Shaper): void {
  facadesOf(model, ringAt(WALLS.share)).forEach((wall, i) => {
    const { length } = wall
    const window = {
      ...{ middle: length / 2, width: Math.min(1.1, length * 0.5), foot: 1.1 },
      ...{ spring: 3, top: 3.8 },
    }
    wall.wall(
      rectangle(0, -0.4, length, WALLS.high),
      i % 2 || length < 1.6 ? [] : [archedOpening(window, 0.35, SIDE, DARK_ROOM)],
      STONE,
    )
  })
}
