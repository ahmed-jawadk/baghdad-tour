import { facadesOf } from '../kit/facade.ts'
import { rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addDrum,
  addFinial,
  addHoneycomb,
  addParapet,
  addStages,
  archedOpening,
  DARK_GLASS,
  DARK_ROOM,
} from '../kit/parts.ts'
import { Shaper } from '../kit/shaper.ts'
import { brick, carved, smooth } from '../kit/stuff.ts'
import { outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const OLD = brick('#c2a87b', 0.15)
const OLD_EDGE = brick('#cfb88c', 0.55)
const PATTERN = carved('#bca273', 0.85)
const NEW = brick('#b99a6c', 0.45)
const NEW_EDGE = brick('#c6a87a', 0.75)
/** Inside the niches of the honeycomb. */
const SHADE = brick('#94805c', 0.2)
const ROOF = smooth('#b7a585')

/** Heights of the minaret, read from a photo and scaled to 34 m. Sources give 34 and 35 m. */
const TOWER = { base: 4.6, shaft: 18.6, rim: 27.2, top: 31.3 } as const
const HALL = { wall: 11.6, ring: 13.3, dome: 18.4 } as const

/** منارة سوق الغزل, the oldest tower on the skyline of Rusafa, and the mosque of the 1960s beside it. */
export const buildKhulafa: ModelBuilder = (site, { main, near }) => {
  const outline = outlineOf(site)
  const hall = standOn(outline, [-1, -1], main)
  const own = hall.localRing(outline)
  hall.prism([own], -0.4, HALL.wall, NEW, ROOF)
  for (const wall of facadesOf(hall, own)) {
    const middle = wall.length / 2
    const window: Arch = { middle, width: 1.7, foot: 2.2, spring: 6.4, top: 7.9 }
    wall.raised([rectangle(0, HALL.wall - 1.6, wall.length, HALL.wall - 0.6)], 0, 0.1, PATTERN)
    addParapet(wall, HALL.wall - 0.6, 1, NEW_EDGE)
    if (wall.length < 5) continue
    // The windows are tall slots between brick frames.
    wall.raised([rectangle(middle - 0.85, 2.2, middle + 0.85, 7.9)], 0, 0.02, DARK_GLASS)
    addArchFrame(wall, window, 0.35, 0.3, NEW_EDGE)
  }
  const dome = site.rounds.find((r) => !r.tower)
  if (!dome) throw new Error('The dome of Al-Khulafa is not on the map')
  const at = hall.local(dome.x, dome.y)
  addDrum(hall, at, dome.radius, 24, (side) => {
    const shape: Arch = {
      ...{ middle: side.length / 2, width: 1.25, foot: HALL.wall + 0.25, spring: HALL.wall + 0.75 },
      ...{ top: HALL.wall + 1.35 },
    }
    side.wall(
      rectangle(0, HALL.wall, side.length, HALL.ring),
      [archedOpening(shape, 0.4, NEW_EDGE, DARK_ROOM)],
      NEW,
    )
  })
  addDome(hall, [at[0], at[1], HALL.ring], {
    ...{ radius: dome.radius + 0.35, high: HALL.dome - HALL.ring, stuff: carved('#b5976a', 0.6) },
    ...{ belly: 1, shoulder: 0.72, sides: 48, finial: 1.5 },
  })

  const gallery = outlineOf(site, 1)
  addGallery(new Shaper(main, hall.x, hall.y, hall.turn), gallery)

  const tower = site.rounds.find((r) => r.tower)
  if (!tower) throw new Error('The minaret of Al-Khulafa is not on the map')
  const place = hall.local(tower.x, tower.y)
  addTower(hall, hall.into(near), place)
  return [
    { ring: outline, foot: -0.5, top: HALL.wall },
    roundOf(hall, at, dome.radius, HALL.wall, HALL.dome),
    { ring: gallery, foot: -0.5, top: 8.4 },
    roundOf(hall, place, 4.2, -0.5, TOWER.base),
    roundOf(hall, place, 3.1, TOWER.base, TOWER.top),
  ]
}

/** The hall in front of the dome, with a row of pointed arches. */
function addGallery(model: Shaper, ring: readonly number[]): void {
  const high = 8.4
  const own = model.localRing(ring)
  model.plate([own], high - 0.5, ROOF)
  for (const wall of facadesOf(model, own)) {
    const bays = Math.max(1, Math.round(wall.length / 3.1))
    const wide = wall.length / bays
    const arches = Array.from({ length: bays }, (_, i): Arch => ({
      ...{ middle: (i + 0.5) * wide, width: wide - 0.95, foot: 0.5, spring: 4, top: 5.6 },
    }))
    wall.wall(
      rectangle(0, -0.4, wall.length, high),
      arches.map((shape) => archedOpening(shape, 0.7, NEW_EDGE, DARK_GLASS)),
      NEW,
    )
    arches.forEach((shape) => addArchFrame(wall, shape, 0.2, 0.12, NEW_EDGE))
    wall.raised([rectangle(0, 6.4, wall.length, 7.2)], 0, 0.12, PATTERN)
  }
}

function addTower(model: Shaper, near: Shaper, [right, front]: readonly [number, number]): void {
  const { base, shaft, rim, top } = TOWER
  // Twelve sides at the foot, with the first honeycomb of brick above them.
  model.turned(
    [right, front, -0.4],
    [
      [0, 4.3],
      [2, 4.3],
    ],
    12,
    PATTERN,
    { facets: true },
  )
  model.turned(
    [right, front, 1.6],
    [
      [0, 4.32],
      [base - 2.2, 4.32],
      [base - 2, 4.4],
      [base - 1.6, 4.4],
      [base - 1.599, 2.9],
    ],
    12,
    OLD_EDGE,
    {
      facets: true,
    },
  )
  const niches = near.at(right, front)
  addDrum(niches, [0, 0], 4.3, 12, (side) => {
    for (const x of [0.28, 0.72]) {
      const shape: Arch = { middle: side.length * x, width: 0.8, foot: 1.8, spring: 2.5, top: 3.2 }
      side.raised(
        [rectangle(shape.middle - 0.55, 1.65, shape.middle + 0.55, 3.45)],
        0,
        0.1,
        PATTERN,
      )
      addArchFrame(side, shape, 0.12, 0.2, OLD_EDGE)
    }
  })
  const end = addStages(
    model,
    [right, front, base],
    [
      { high: 0.9, foot: 3.25, head: 3.2, stuff: OLD_EDGE },
      { high: shaft - base - 2.6, foot: 3.12, head: 2.86, stuff: carved('#c2a87b', 1.25) },
      { high: 0.4, foot: 2.98, stuff: OLD_EDGE },
      { high: 0.9, foot: 2.86, stuff: PATTERN },
      { high: 0.4, foot: 2.98, stuff: OLD_EDGE },
    ],
    28,
  )
  // Its famous honeycomb: five rows of niches that lean outwards.
  const comb = { from: 2.9, to: 4.15, high: rim - 1.5 - end, rows: 5, around: 16 }
  addHoneycomb(near, [right, front, end], comb, OLD_EDGE, SHADE)
  model.turned(
    [right, front, end],
    [
      [0, 2.5],
      [comb.high, 3.5],
    ],
    24,
    OLD,
  )
  addStages(
    model,
    [right, front, rim - 1.5],
    [
      { high: 0.3, foot: 4.25, stuff: OLD_EDGE },
      { high: 1.2, foot: 4.12, stuff: PATTERN },
      { high: 0.25, foot: 4.22, stuff: OLD_EDGE },
    ],
    28,
  )
  model.turned(
    [right, front, rim],
    [
      [0, 1.78],
      [top - rim - 0.4, 1.72],
    ],
    20,
    PATTERN,
  )
  model.turned(
    [right, front, top - 0.45],
    [
      [0, 1.72],
      [0.05, 1.9],
      [0.4, 1.9],
      [0.45, 1.74],
    ],
    20,
    OLD_EDGE,
  )
  addDome(model, [right, front, top], {
    ...{ radius: 1.76, high: 2.1, stuff: OLD, sides: 20, belly: 1.03, shoulder: 0.6, finial: 0 },
  })
  addFinial(model, [right, front, top + 2.05], 0.9)
}
