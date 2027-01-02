import { facadesOf, type Facade } from '../../kit/facade.ts'
import { block } from '../../kit/hall.ts'
import { rectangle } from '../../kit/outlines.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { smooth } from '../../kit/stuff.ts'
import { BRICK, DARK, EDGE, GREEN_GLASS, PALE, SLAB, TOWERS, UP } from './plan.ts'

/** Half widths: the shaft in the middle goes on above the shoulders, and the crown is narrower again. */
const SHAFT = { wide: 2.45, deep: 3.9 } as const
const CROWN = { wide: 2.1, deep: 2.9 } as const
const DIAL = { radius: 1.35, heart: 0.55 } as const
const HANDS = smooth('#1d1a18')
const POST = smooth('#ded6c6')
const GROOVE = smooth('#7d4f34')

/** One clock tower. `near` stands in the same place and writes the fine parts. */
export function addTower(model: Shaper, near: Shaper): void {
  const { half } = TOWERS
  model.box([0, 0, -0.4], [half * 2, half * 2, UP.shoulder + 0.4], BRICK, { lid: SLAB })
  model.box([0, 0, -0.4], [SHAFT.wide * 2, SHAFT.deep * 2, UP.crown - 1.2], BRICK)
  // Just below the crown, the shaft leans back a little.
  model.box([0, 0, UP.crown - 1.6], [SHAFT.wide * 2, SHAFT.deep * 2, 1.6], BRICK, {
    top: [CROWN.wide / SHAFT.wide, CROWN.deep / SHAFT.deep],
  })
  for (const side of [-1, 1]) addShoulder(model, side)
  for (const wall of facadesOf(model, block(-CROWN.wide, -CROWN.deep, CROWN.wide, CROWN.deep)))
    addGrooves(wall)
  model.box([0, 0, UP.tower - 0.3], [CROWN.wide * 2 - 0.1, CROWN.deep * 2 - 0.1, 0.3], EDGE)

  const [front] = facadesOf(model, block(-SHAFT.wide, -SHAFT.deep, SHAFT.wide, SHAFT.deep))
  if (!front) return
  addClock(front, front.on(near))
  addSlit(front)
  for (const up of [0.35, 1.05])
    model.box([0, 0, up], [half * 2 + 0.12, SHAFT.deep * 2 + 0.12, 0.32], PALE)
}

/** A flat roof on thin posts stands on both sides of the shaft, below the clock. */
function addShoulder(model: Shaper, side: number): void {
  const right = side * (TOWERS.half - 0.5)
  model.box([right, 0, UP.canopy], [2.6, 6, 0.22], SLAB, { floor: true })
  for (const front of [-2.4, 0, 2.4])
    model.box(
      [right + side * 0.35, front, UP.shoulder],
      [0.14, 0.14, UP.canopy - UP.shoulder],
      POST,
    )
  model.box([side * (TOWERS.half + 0.15), 0, 12.5], [0.5, 3.4, 4.8], BRICK, { top: [0.3, 1] })
}

/** Deep upright grooves between narrow fins. The fins in the middle are a little higher. */
function addGrooves(wall: Facade): void {
  const count = Math.round(wall.length / 0.52)
  const pitch = wall.length / count
  wall.sheet([rectangle(0, UP.crown - 0.1, wall.length, UP.tower - 0.35)], GROOVE, -0.34)
  for (let i = 0; i <= count; i++) {
    const away = Math.abs(i / count - 0.5) * 2
    const top = UP.tower - (away > 0.72 ? 0.55 : 0)
    wall.box(i * pitch, UP.crown - 0.1, -0.5, [0.24, 0.5, top - UP.crown + 0.1], BRICK, true)
  }
}

/** The face is the brick of the tower itself: a dark ring, twelve strokes and a pale heart. */
function addClock(wall: Facade, fine: Facade): void {
  const middle = wall.length / 2
  const up = UP.clock
  const circle = (radius: number): number[] =>
    Array.from({ length: 32 }, (_, i) => {
      const angle = (i / 32) * Math.PI * 2
      return [middle + Math.cos(angle) * radius, up + Math.sin(angle) * radius]
    }).flat()
  wall.raised([circle(DIAL.radius), circle(DIAL.radius - 0.1)], 0, 0.06, DARK)
  wall.disc(middle, up, DIAL.heart, 0, 0.07, PALE)
  /** A bar from one distance to another, at an angle clockwise from twelve. */
  const bar = (angle: number, from: number, to: number, half: number): number[] => {
    const [s, c] = [Math.sin(angle), Math.cos(angle)]
    const point = (along: number, aside: number): number[] => [
      middle + s * along - c * aside,
      up + c * along + s * aside,
    ]
    return [...point(from, half), ...point(from, -half), ...point(to, -half), ...point(to, half)]
  }
  for (let i = 0; i < 12; i++) fine.sheet([bar((i / 6) * Math.PI, 0.88, 1.16, 0.05)], HANDS, 0.04)
  // Ten past eight.
  wall.sheet([bar(4.27, -0.15, 0.72, 0.07)], HANDS, 0.1)
  wall.sheet([bar(Math.PI / 3, -0.2, 1.1, 0.05)], HANDS, 0.11)
  wall.box(middle, up - 2.05, 0, [1.1, 0.5, 0.16], SLAB)
}

/** A tall narrow window between two ribs, just above the foot. */
function addSlit(wall: Facade): void {
  const middle = wall.length / 2
  wall.sheet([rectangle(middle - 0.5, 4.6, middle + 0.5, 8.6)], GREEN_GLASS, 0.03)
  for (const aside of [-0.95, -0.62, 0.62, 0.95])
    wall.box(middle + aside, 4.3, 0, [0.2, 0.22, 4.8], EDGE)
  wall.sheet([rectangle(middle - 0.6, 2, middle + 0.6, 3.6)], GREEN_GLASS, 0.03)
}
