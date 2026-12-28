import type { Ring } from '@/engine/city/build/lathe.ts'
import { facadesOf, type Facade } from '../kit/facade.ts'
import { rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addParapet, archedOpening, DARK_ROOM } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, smooth } from '../kit/stuff.ts'
import { outlineOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#cbab74', 0.3)
const EDGE = brick('#d6ba86', 0.6)
const PLASTER = smooth('#d9c199')
const ROOF = smooth('#bfae90')
const RAIL = smooth('#7d3524')

const UP = { floor: 5.2, roof: 11 } as const
const BAY = 4.5

/** القشلة: along the garden, two floors of round arches on round columns. Built from a photo. */
export const buildQishla: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  // The garden and the clock lie in the south-west.
  const model = standOn(ring, [-0.79, -0.62], main)
  const own = model.localRing(ring)
  model.plate([own], UP.roof - 0.7, ROOF)
  const fine = facadesOf(model.into(near), own)
  facadesOf(model, own).forEach((wall, i) => {
    const garden = wall.place(0, 0, 1)[1] - wall.place(0, 0, 0)[1] > 0.7
    if (garden && wall.length > 7) addArcade(model, wall, fine[i] ?? wall)
    else addPlainWall(wall)
    addParapet(wall, UP.roof - 0.75, 0.9, EDGE)
  })
  return [{ ring, foot: -0.5, top: UP.roof }]
}

const COLUMN: readonly Ring[] = [
  [0, 0.78],
  [0.5, 0.78],
  [0.55, 0.62],
  [3.9, 0.58],
  [4, 0.72],
  [4.15, 0.72],
  [4.2, 0.62],
  [4.45, 0.66],
  [4.7, 0.86],
  [4.95, 0.86],
]

function addArcade(model: Shaper, wall: Facade, fine: Facade): void {
  const { length } = wall
  const bays = Math.max(1, Math.round(length / BAY))
  const wide = length / bays
  const row = (foot: number, spring: number, top: number): Arch[] =>
    Array.from({ length: bays }, (_, i) => ({
      ...{ middle: (i + 0.5) * wide, width: wide * 0.62, foot, spring, top, style: 'round' },
    }))
  const below = row(-0.3, 2.7, 4.1)
  const above = row(UP.floor + 0.55, 8, 9.35)
  wall.wall(
    rectangle(0, -0.4, length, UP.roof),
    [...below, ...above].map((shape) => archedOpening(shape, 2.3, PLASTER, PLASTER)),
    BRICK,
  )
  for (const shape of [...below, ...above]) {
    addArchFrame(fine, shape, 0.22, 0.07, EDGE)
    // A tall wooden door in the shade behind every arch.
    const { middle, foot } = shape
    const door = rectangle(middle - 0.6, foot, middle + 0.6, foot + 2.5)
    wall.sheet([door], DARK_ROOM, -2.26)
    fine.box(middle, foot + 2.5, -2.25, [1.4, 0.05, 0.12], RAIL)
    for (const side of [-0.65, 0.65]) fine.box(middle + side, foot, -2.25, [0.1, 0.05, 2.5], RAIL)
  }
  for (const { middle, width } of above) {
    const foot = UP.floor + 0.55
    wall.box(middle, foot + 0.95, -0.2, [width, 0.09, 0.09], RAIL)
    const bars = Math.round(width / 0.2)
    for (let i = 0; i <= bars; i++)
      fine.box(middle - width / 2 + (i * width) / bars, foot, -0.18, [0.05, 0.05, 0.95], RAIL)
  }
  for (let i = 1; i < bays; i++) {
    const [right, front] = wall.place(i * wide, 0, 0.12)
    model.turned([right, front, 0], COLUMN, 14, EDGE)
    wall.disc(i * wide, 9.3, 0.36, 0, 0.09, EDGE)
  }
  wall.raised([rectangle(0, UP.floor - 0.05, length, UP.floor + 0.25)], 0, 0.16, EDGE)
  const panels = bays * 2
  for (let i = 0; i < panels; i++) {
    const x = ((i + 0.5) * length) / panels
    fine.raised([rectangle(x - wide * 0.2, 9.95, x + wide * 0.2, 10.2)], 0, 0.06, EDGE)
  }
}

/** Towards the river, the market and the lanes: rows of windows between flat pillars. */
function addPlainWall(wall: Facade): void {
  const { length } = wall
  const bays = length > 5 ? Math.round(length / BAY) : 0
  const wide = length / Math.max(1, bays)
  const windows = [1.2, UP.floor + 1.1].flatMap((foot) =>
    Array.from({ length: bays }, (_, i): Arch => ({
      ...{ middle: (i + 0.5) * wide, width: 1.25, foot, spring: foot + 1.9, top: foot + 2.2 },
      style: 'segment',
    })),
  )
  wall.wall(
    rectangle(0, -0.4, length, UP.roof),
    windows.map((shape) => archedOpening(shape, 0.35, EDGE, DARK_ROOM)),
    BRICK,
  )
  for (let i = 0; i <= bays && bays > 0; i++)
    wall.box(i * wide, 0, 0, [0.6, 0.16, UP.roof - 0.75], EDGE)
  wall.raised([rectangle(0, UP.floor - 0.05, length, UP.floor + 0.25)], 0, 0.2, EDGE)
}
