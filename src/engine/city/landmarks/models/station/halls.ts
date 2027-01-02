import { facadesOf, type Facade, type Opening } from '../../kit/facade.ts'
import { block, facingInwards } from '../../kit/hall.ts'
import { rectangle } from '../../kit/outlines.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { BRICK, EDGE, GREEN_GLASS, HALL, PALE, ROOF, SLAB, UP } from './plan.ts'

/** Metres between two windows, and the sizes of both rows. */
const PITCH = 3.7
const WINDOWS = [
  { wide: 1.35, foot: 2.5, top: 4.6 },
  { wide: 1.2, foot: 6.7, top: 8.1 },
] as const
/** Shorter walls than this stay closed. */
const SHORT = 4

/** The long wings with two rows of green windows below a thin roof that stands out. */
export function addHalls(
  model: Shaper,
  near: Shaper,
  ring: readonly number[],
  courts: readonly (readonly number[])[],
): void {
  model.plate([ring, ...courts], UP.wing, ROOF)
  const inside = courts.flatMap((court) => facadesOf(model, facingInwards(court)))
  for (const wall of [...facadesOf(model, ring), ...inside]) {
    wall.wall(rectangle(0, -0.4, wall.length, UP.wing), windowsOf(wall), BRICK)
    addEaves(wall)
    if (wall.length < SHORT) continue
    // White and brown stripes of stone around the foot.
    for (const up of [0.35, 1.05])
      wall.raised([rectangle(0, up, wall.length, up + 0.32)], 0, 0.06, PALE)
    const fine = wall.on(near)
    for (const along of middlesOf(wall)) {
      fine.box(along, WINDOWS[0].top + 0.05, 0, [1.9, 0.55, 0.12], SLAB)
      for (const { wide, foot, top } of WINDOWS) {
        fine.box(along, foot - 0.14, 0, [wide + 0.3, 0.12, 0.14], EDGE)
        fine.box(along, foot, -0.2, [0.07, 0.05, top - foot], SLAB)
      }
    }
  }
  addAttic(model)
}

/** A lower roof with a row of small windows steps up to the dome. */
function addAttic(model: Shaper): void {
  const ring = block(HALL.left, HALL.back, HALL.right, HALL.front)
  model.plate([ring], UP.attic, ROOF)
  for (const wall of facadesOf(model, ring)) {
    const middle = wall.length / 2
    const openings = [-1.5, -0.5, 0.5, 1.5].map((step): Opening => {
      const along = middle + step * 1.25
      return {
        shape: rectangle(along - 0.45, 11, along + 0.45, 12.1),
        ...{ deep: 0.2, side: EDGE, back: GREEN_GLASS },
      }
    })
    wall.wall(rectangle(0, UP.wing, wall.length, UP.attic), openings, BRICK)
    wall.box(middle, UP.attic - 0.1, -0.3, [wall.length + 0.8, 0.75, 0.3], SLAB)
  }
}

const addEaves = (wall: Facade): void =>
  wall.box(wall.length / 2, UP.wing - 0.45, -0.3, [wall.length + 1, 1.1, 0.24], SLAB)

const middlesOf = ({ length }: Facade): number[] => {
  const count = length < SHORT ? 0 : Math.max(1, Math.floor(length / PITCH))
  return Array.from({ length: count }, (_, i) => ((i + 0.5) / count) * length)
}

const windowsOf = (wall: Facade): Opening[] =>
  middlesOf(wall).flatMap((along) =>
    WINDOWS.map(({ wide, foot, top }) => ({
      shape: rectangle(along - wide / 2, foot, along + wide / 2, top),
      ...{ deep: 0.22, side: EDGE, back: GREEN_GLASS },
    })),
  )
