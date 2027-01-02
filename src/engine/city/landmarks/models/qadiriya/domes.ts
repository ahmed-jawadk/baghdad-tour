import type { RoundPart } from '@/shared/landmarks.ts'
import { block, wallsFacing, addHall } from '../../kit/hall.ts'
import { IRON } from '../../kit/old-brick.ts'
import { domeRings } from '../../kit/outlines.ts'
import { addFinial, DARK_ROOM } from '../../kit/parts.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { smooth, tiles, type Stuff } from '../../kit/stuff.ts'
import { roundOf, type Solid } from '../../model.ts'
import {
  BLUE_DOME,
  CORNICE,
  FLAT_ROOF,
  GREAT_DOME,
  TURQUOISE_LINE,
  UP,
  VERSES,
  YELLOW_BRICK,
} from './sizes.ts'

const SHEETS = tiles('plain', '#c3c6bf', 0.85)
const LEAD = smooth('#b9bbb3')
const FLOWERS = tiles('vines', '#2f57a5', 1.05)
const TILED_WALL = tiles('flowers', '#3a66ab', 0.8)
/** Brown brick with a dark net of lozenges. */
const NET = tiles('net', '#7f654c', 0.6)
const PLASTER = smooth('#cfcabc')
const WINDOW = smooth('#7d7f7a')

/** The wide pale dome, the blue one over the tomb, and about forty small ones on the roofs around them. */
export function addDomes(model: Shaper, rounds: readonly RoundPart[]): Solid[] {
  const [great, blue, ...small] = rounds.filter(({ tower }) => !tower)
  if (!great || !blue) throw new Error('The domes of الحضرة القادرية are not on the map')
  const [g, b] = [model.local(great.x, great.y), model.local(blue.x, blue.y)]
  addGreatDome(model, g, great.radius)
  addBlueDome(model, b, blue.radius)
  for (const { x, y, radius } of small) addSmallDome(model, model.local(x, y), radius)
  return [
    roundOf(model, g, great.radius, UP.court, GREAT_DOME.tip),
    roundOf(model, b, blue.radius, UP.court, BLUE_DOME.tip),
  ]
}

/** So flat that it looks like the sky of the city. It rests on a square block whose corners you see from the street. */
function addGreatDome(model: Shaper, [x, y]: readonly [number, number], radius: number): void {
  const { block: high, foot, tip } = GREAT_DOME
  const half = radius + 0.6
  const walls = addHall(model, block(x - half, y - half, x + half, y + half), {
    ...{ foot: UP.court - 0.3, high, wall: YELLOW_BRICK, edge: CORNICE, roof: FLAT_ROOF },
  })
  for (const wall of wallsFacing(walls, [0, -1])) {
    const middle = wall.length / 2
    wall.box(middle, UP.court, 0, [1.4, 0.05, 1.3], DARK_ROOM)
  }
  const step = [
    [0, radius + 0.45],
    [foot - high + 0.15, radius + 0.45],
    [foot - high + 0.3, radius],
  ] as const
  model.turned([x, y, high - 0.1], step, 64, LEAD)
  const rings = domeRings(radius, tip - foot, { belly: 0.97, shoulder: 0.66, steps: 18 })
  model.turned([x, y, foot], rings, 72, SHEETS, { motifs: 84 })
  const cap = [
    [0, 1.5],
    [0.22, 1.1],
    [0.55, 0.3],
    [0.8, 0.05],
  ] as const
  model.turned([x, y, tip - 0.35], cap, 24, LEAD)
  addFinial(model, [x, y, tip + 0.4], 2.1)
  // A small window stands on each of the two sides that people see.
  for (const side of [1, -1]) {
    const out = y + side * (radius - 2.1)
    model.box([x + 2, out, foot + 1.5], [1.7, 2.2, 1.6], CORNICE)
    model.box([x + 2, out + side * 1.06, foot + 1.75], [1.2, 0.12, 1.1], WINDOW)
  }
}

function addBlueDome(model: Shaper, [x, y]: readonly [number, number], radius: number): void {
  const { band, foot, tip } = BLUE_DOME
  const around = (up: number, high: number, out: number, stuff: Stuff, motifs: number): void =>
    model.turned(
      [x, y, up],
      [
        [0, radius + out],
        [high, radius + out],
        [high + 0.01, radius - 0.1],
      ],
      48,
      stuff,
      { motifs },
    )
  around(UP.court - 0.3, band - UP.court + 0.3, 0, TILED_WALL, 38)
  around(band - 0.05, foot - band, 0.05, VERSES, 50)
  around(foot - 0.12, 0.17, 0.14, TURQUOISE_LINE, 30)
  const rings = domeRings(radius + 0.04, tip - foot, { belly: 1.07, shoulder: 0.6, steps: 16 })
  model.turned([x, y, foot], rings, 56, FLOWERS, { motifs: 30 })
  addFinial(model, [x, y, tip - 0.05], 1.9)
}

/** Those on the side of the brick minaret have brown brick with a dark net. The others are plain and pale. */
function addSmallDome(model: Shaper, [x, y]: readonly [number, number], radius: number): void {
  const left = x < -14
  const stuff = left ? NET : PLASTER
  const foot = UP.court - 0.3
  const drum = [
    [0, radius + 0.1],
    [0.85, radius + 0.1],
    [0.86, radius - 0.15],
  ] as const
  model.turned([x, y, foot], drum, 16, CORNICE)
  const high = radius * (left ? 1.12 : 0.95)
  const rings = domeRings(radius, high, { belly: 1.03, shoulder: 0.55, steps: 7 })
  model.turned([x, y, foot + 0.83], rings, 20, stuff, { motifs: 14 })
  const top = foot + 0.83 + high
  model.rod([x, y, top - 0.05], [x, y, top + 0.8], 0.06, IRON, 4, 0.01)
}
