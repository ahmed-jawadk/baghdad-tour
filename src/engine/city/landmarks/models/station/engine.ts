import { Facade } from '../../kit/facade.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { polished, smooth } from '../../kit/stuff.ts'

/** Steam engine 405, built in 1912. Its place and its length come from the map. */
export const ENGINE = { right: -2.4, front: 81.3, long: 12.4 } as const

const GREEN = smooth('#2f8a5b')
const DARK_GREEN = smooth('#246e49')
const BLACK = smooth('#24211f')
const STEEL = polished('#8f9294')
const WHITE = smooth('#e9e6df')
const RED = smooth('#a63227')
const WOOD = smooth('#5f4a37')
const COAL = smooth('#171615')

const DRIVERS = [-0.7, 1, 2.7] as const
const SMALL = [-5.4, -4.2, -3, 4.5] as const
/** Metres from the middle of the track to the outside of a wheel. */
const WHEEL = 0.86
const AXIS = 2.4

/** It looks to the right when you stand in front of the station. */
export function addEngine(model: Shaper, near: Shaper): void {
  addTrack(model, near)
  model.box([-0.1, 0, 1.02], [11.2, 1.5, 0.4], BLACK, { floor: true })
  model.box([1.6, 0, 1.42], [7.4, 2.5, 0.07], BLACK, { floor: true })

  // The boiler with its bands, the black smoke box and the chimney.
  model.rod([0, 0, AXIS], [4.1, 0, AXIS], 0.7, GREEN, 18)
  for (const right of [1, 2.2, 3.4])
    near.rod([right, 0, AXIS], [right + 0.08, 0, AXIS], 0.72, DARK_GREEN, 18)
  model.rod([4.1, 0, AXIS], [5.2, 0, AXIS], 0.73, BLACK, 18)
  const nose = new Facade(model, [5.2, 0.8], [5.2, -0.8])
  nose.disc(0.8, AXIS, 0.73, -0.1, 0, BLACK)
  nose.disc(0.8, AXIS, 0.52, 0, 0.08, smooth('#35312e'))
  model.turned(
    [4.65, 0, AXIS + 0.6],
    [
      [0, 0.3],
      [0.2, 0.2],
      [1.15, 0.24],
      [1.2, 0.34],
      [1.34, 0.34],
      [1.35, 0.05],
    ],
    14,
    BLACK,
  )
  model.turned(
    [3, 0, AXIS + 0.55],
    [
      [0, 0.46],
      [0.15, 0.36],
      [0.6, 0.36],
      [0.82, 0.24],
      [0.9, 0.02],
    ],
    14,
    GREEN,
  )
  model.box([1.5, 0, AXIS + 0.6], [0.55, 0.5, 0.45], DARK_GREEN)
  near.turned(
    [5.35, 0, AXIS + 0.75],
    [
      [0, 0.06],
      [0.1, 0.2],
      [0.35, 0.2],
      [0.45, 0.05],
    ],
    10,
    BLACK,
  )

  // The cab, open at the sides, and the tender with coal.
  const walls = smooth('#1f1c1a')
  model.box([-1.3, 0, 1.42], [2.4, 2.5, 1], GREEN)
  model.box([-1.3, 0, 2.42], [2.3, 2.3, 0.95], walls)
  for (const right of [-2.4, -1.15, -0.2]) model.box([right, 0, 2.42], [0.22, 2.5, 0.95], GREEN)
  model.box([-1.3, 0, 3.37], [2.8, 2.7, 0.16], DARK_GREEN, { top: [0.96, 0.7], floor: true })
  model.box([-4.35, 0, 1.42], [3.2, 2.5, 1.15], GREEN, { lid: COAL })
  model.box([-4.35, 0, 2.5], [2.6, 1.9, 0.4], COAL, { top: [0.7, 0.5] })

  for (const side of [1, -1]) addWheels(model, near, side)
  model.box([5.6, 0, 1.05], [0.16, 2.5, 0.42], RED, { floor: true })
  for (const front of [-0.8, 0.8])
    near.rod([5.68, front, 1.26], [6.1, front, 1.26], 0.17, BLACK, 10)
}

function addWheels(model: Shaper, near: Shaper, side: number): void {
  const ends = [
    [-6.2 * side, WHEEL * side],
    [6.2 * side, WHEEL * side],
  ] as const
  const [wall, fine] = [new Facade(model, ...ends), new Facade(near, ...ends)]
  const along = (right: number): number => 6.2 + right * side
  const wheel = (right: number, radius: number): void => {
    wall.disc(along(right), 0.28 + radius, radius, -0.16, 0, WHITE)
    wall.disc(along(right), 0.28 + radius, radius - 0.09, 0, 0.02, BLACK)
    fine.disc(along(right), 0.28 + radius, 0.15, 0.02, 0.08, WHITE)
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI
      const [dx, dy] = [Math.cos(angle) * (radius - 0.1), Math.sin(angle) * (radius - 0.1)]
      const [a, b] = [
        fine.place(along(right) - dx, 0.28 + radius - dy, 0.04),
        fine.place(along(right) + dx, 0.28 + radius + dy, 0.04),
      ]
      near.rod(a, b, 0.035, STEEL, 4)
    }
  }
  for (const right of DRIVERS) wheel(right, 0.62)
  for (const right of SMALL) wheel(right, 0.4)
  // The rod that joins the large wheels, and the cylinder that pushes it.
  wall.box(along(1), 0.62, 0.1, [3.7, 0.08, 0.14], STEEL, true)
  wall.box(along(4.2), 0.72, 0, [1, 0.34, 0.5], BLACK, true)
  fine.box(along(3), 0.9, 0.12, [2, 0.06, 0.08], STEEL, true)
}

/** A short piece of track on a low bed of gravel. */
function addTrack(model: Shaper, near: Shaper): void {
  model.box([0, 0, -0.2], [31, 3.4, 0.28], smooth('#8c8374'), { top: [0.98, 0.8] })
  for (const front of [-0.72, 0.72]) model.box([0, front, 0.08], [31, 0.08, 0.2], smooth('#6b4a38'))
  for (let i = 0; i < 42; i++) near.box([-15 + i * 0.73, 0, 0.02], [0.24, 2.4, 0.11], WOOD)
}
