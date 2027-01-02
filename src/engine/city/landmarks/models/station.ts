import { at } from '@/shared/outline.ts'
import { addFence } from '../kit/fence.ts'
import { addFlag } from '../kit/flag.ts'
import { Shaper } from '../kit/shaper.ts'
import { brick, smooth } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder, type Solid } from '../model.ts'
import { addEngine, ENGINE } from './station/engine.ts'
import { addHalls } from './station/halls.ts'
import { HALL, PORTICO, TOWERS, UP } from './station/plan.ts'
import { addPortico } from './station/portico.ts'
import { addRotunda } from './station/rotunda.ts'
import { addTower } from './station/tower.ts'

/** From the trains to شارع دمشق. */
const SQUARE = [0.627, -0.779] as const
/** Left, middle and right of the old engine, as in the photo of 2012. */
const FLAGS = [-8.5, -2.8, 2.9, 8.6] as const
/** The map draws the wall at the street in one line. These pieces of it lie along the street, and the gate is open. */
const STREET = [
  [1, 4],
  [6, 7],
] as const
const FENCE = {
  post: brick('#c08a5c', 0.5),
  edge: smooth('#d8c9a8'),
  bars: smooth('#26323c'),
  globe: smooth('#f3f1ea'),
} as const

/** المحطة العالمية by J. M. Wilson: two clock towers, a green dome, and an old steam engine in front of them. */
export const buildStation: ModelBuilder = (site, parts) => {
  const { main, near, far, signs } = parts
  const ring = outlineOf(site)
  const { turn } = standOn(ring, SQUARE, main)
  // Counted from the middle of the outline on the map, which is what plan.ts was measured from.
  const model = new Shaper(main, site.x, site.y, turn)
  const fine = model.into(near)
  const courts = (site.shapes[0] ?? []).slice(1)
  addHalls(
    model,
    fine,
    model.localRing(ring),
    courts.map((court) => model.localRing(court)),
  )
  addPortico(model, fine, signs)
  addRotunda(model)
  for (const right of TOWERS.rights)
    addTower(model.at(right, TOWERS.front), fine.at(right, TOWERS.front))
  addEngine(model.at(ENGINE.right, ENGINE.front), fine.at(ENGINE.right, ENGINE.front))
  for (const right of FLAGS)
    addFlag(model, signs, [right, ENGINE.front + 4], { high: 9.5, long: 2.7, turn: 0.5 })

  const line = site.walls?.[0] ?? []
  const fences = STREET.flatMap(([from, to]): Solid[] =>
    addFence(model, { near: fine, far: model.into(far) }, pointsOf(model, line, from, to), FENCE),
  )
  const { half } = TOWERS
  return [
    { ring, foot: -0.5, top: UP.wing },
    blockOf(model, [PORTICO.left, PORTICO.glass, PORTICO.right, PORTICO.front], -0.5, UP.board),
    blockOf(model, [HALL.left, HALL.back, HALL.right, HALL.front], UP.wing, UP.attic),
    roundOf(model, HALL.dome, HALL.radius, UP.attic, UP.tip),
    ...TOWERS.rights.map((right) =>
      blockOf(
        model,
        [right - half, TOWERS.front - half, right + half, TOWERS.front + half],
        -0.5,
        UP.tower,
      ),
    ),
    blockOf(
      model,
      [
        ENGINE.right - ENGINE.long / 2,
        ENGINE.front - 1.3,
        ENGINE.right + ENGINE.long / 2,
        ENGINE.front + 1.3,
      ],
      -0.5,
      3.6,
    ),
    ...fences,
  ]
}

const pointsOf = (model: Shaper, line: readonly number[], from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => (from + i) * 2).flatMap((i) =>
    model.local(at(line, i), at(line, i + 1)),
  )
