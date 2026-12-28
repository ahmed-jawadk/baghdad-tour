import { reversed, turn } from '@/shared/outline.ts'
import type { LandmarkSite } from '@/shared/landmarks.ts'
import { facadesOf, type Facade } from '../kit/facade.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addFinial,
  addHoneycomb,
  addParapet,
  addStages,
  archedOpening,
  GOLD,
} from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, polished, smooth, tiles, upright } from '../kit/stuff.ts'
import { outlineOf, roundOf, standOn, withoutSpareCorners, type ModelBuilder } from '../model.ts'

const BRICK = brick('#cdb181', 0.35)
const EDGE = brick('#d8bf92', 0.7)
const ROOF = smooth('#cbbfa8')
const GOLD_DARK = polished('#b9822a')
const BLUE = '#2b8f9c'
const FLOWERS = tiles('flowers', BLUE, 0.9)
const BORDER = tiles('border', BLUE, 0.7)
const NAVY = tiles('plain', '#22357a', 1)
const GLAZED = tiles('diamonds', BLUE, 0.5)
const TURQUOISE = tiles('plain', '#35a7a8', 1)
const WOOD = smooth('#7a5230')

/** The heights come from OpenStreetMap: walls 15 m, minarets 35 m, the golden domes up to 33 m. */
const UP = { wall: 14, court: 9.6, gate: 16.5, drum: 17, dome: 24.6, tip: 31.4, tower: 35 } as const

/** الكاظمية: two golden domes and four tall minarets. Seen from outside only. */
export const buildKadhimiya: ModelBuilder = (site, { main, near }) => {
  const shrine = outlineOf(site)
  // The street with the best view comes from the south, باب القبلة.
  const model = standOn(shrine, [0, -1], main)
  const fine = model.into(near)
  const parts = [0, 1, 2, 3].map((i) => outlineOf(site, i))
  for (const ring of parts) {
    const own = model.localRing(ring)
    model.plate([own], UP.wall - 0.6, ROOF)
    addWalls(model, fine, own, UP.wall)
  }
  const court = addCourt(model, fine, site)
  const domes = site.rounds.filter((r) => !r.tower && r.radius > 4)
  for (const { x, y, radius } of domes) {
    const place = model.local(x, y)
    // The third dome belongs to the mosque in the north. It is blue.
    if (radius > 5.8) addBlueDome(model, place, radius)
    else addGoldenDome(model, place, radius)
  }
  const towers = site.rounds.filter((r) => r.tower)
  for (const { x, y, radius } of towers)
    if (radius > 1) addMinaret(model, fine, model.local(x, y))
    else addTurret(model, model.local(x, y))
  return [
    ...parts.map((ring) => ({ ring, foot: -0.5, top: UP.wall })),
    ...court,
    ...domes.map(({ x, y, radius }) => roundOf(model, model.local(x, y), radius, UP.wall, UP.tip)),
  ]
}

/** The frames around the niches are only drawn close to the camera. There are hundreds of them. */
function addWalls(model: Shaper, fine: Shaper, ring: readonly number[], top: number): void {
  const frames = facadesOf(fine, ring)
  facadesOf(model, ring).forEach((wall, i) => addWall(wall, frames[i] ?? wall, top))
}

/** Two rows of pointed niches, filled with tiles, between edges of pale brick. */
function addWall(wall: Facade, frames: Facade, top: number): void {
  const { length } = wall
  wall.wall(rectangle(0, -0.4, length, top), [], BRICK)
  wall.raised([rectangle(0, top - 1.3, length, top - 0.45)], 0, 0.12, NAVY)
  addParapet(wall, top - 0.45, 0.8, BORDER)
  if (length < 3) return
  const bays = Math.max(1, Math.round(length / 4.6))
  const wide = length / bays
  const high = (top - 2) / 2
  for (let bay = 0; bay < bays; bay++) {
    const middle = (bay + 0.5) * wide
    for (const foot of [0.4, 0.4 + high]) {
      const shape: Arch = {
        ...{
          steps: 4,
          middle,
          width: wide * 0.6,
          foot,
          spring: foot + high * 0.5,
          top: foot + high * 0.84,
        },
      }
      wall.sheet([arch(shape)], FLOWERS, 0.04)
      addArchFrame(frames, shape, 0.22, 0.14, EDGE)
    }
  }
}

/** The wall around the courtyards, with its gates. Returns what the motorcycle can't pass. */
function addCourt(model: Shaper, fine: Shaper, site: LandmarkSite) {
  const rings = site.shapes[4]
  const outside = rings?.[0]
  if (!rings || !outside) return []
  const all = rings.map((ring, i) => facing(model.localRing(withoutSpareCorners(ring)), i === 0))
  model.plate(all, UP.court - 0.6, ROOF)
  const frames = facadesOf(fine, all[0] ?? [])
  facadesOf(model, all[0] ?? []).forEach((wall, i) => {
    // Two pieces of the wall stand forward in the middle of the southern and the eastern side: the gates.
    const [right, front] = wall.place(wall.length / 2, 0, 0)
    const gate = GATES.some(([x, y]) => {
      const [gx, gy] = model.local(x, y)
      return Math.hypot(gx - right, gy - front) < 6 && wall.length > 6
    })
    if (gate) addGate(wall)
    else addWall(wall, frames[i] ?? wall, UP.court)
  })
  for (const ring of all.slice(1)) addWalls(model, fine, ring, UP.court)
  return rings.map((ring) => ({ ring, foot: -0.5, top: UP.court }))
}

/** باب القبلة and باب المراد, in world metres. */
const GATES = [
  [-6535, 5751.3],
  [-6457.5, 5828],
] as const

/** Outer walls look outwards and the walls of a courtyard look into it. */
const facing = (ring: readonly number[], outer: boolean): readonly number[] =>
  turn(ring) < 0 === outer ? ring : reversed(ring)

function addGate(wall: Facade): void {
  const { length } = wall
  const middle = length / 2
  const shape: Arch = { middle, width: 5.2, foot: -0.3, spring: 6.4, top: 9.6 }
  wall.wall(
    rectangle(0, -0.4, length, UP.gate),
    [archedOpening(shape, 1.6, FLOWERS, FLOWERS)],
    tiles('flowers', BLUE, 1.2),
  )
  wall.edge(rectangle(0, UP.court - 1, length, UP.gate), -2.2, 0, BRICK)
  addArchFrame(wall, shape, 0.5, 0.2, BORDER)
  wall.sheet([arch({ middle, width: 3, foot: -0.3, spring: 3.4, top: 4.4 })], WOOD, -1.52)
  for (const x of [0.5, length - 0.5])
    wall.raised([rectangle(x - 0.5, 0, x + 0.5, UP.gate)], 0, 0.2, upright(BLUE, x, 1))
  wall.raised([rectangle(1, UP.gate - 2.2, length - 1, UP.gate - 0.7)], 0, 0.14, NAVY)
  wall.raised([rectangle(0, UP.gate - 0.5, length, UP.gate)], -2.2, 0.3, TURQUOISE)
}

function addGoldenDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const { wall, drum, dome, tip } = UP
  model.turned(
    [right, front, wall - 0.6],
    [
      [0, radius + 0.5],
      [drum - wall, radius + 0.45],
    ],
    8,
    BRICK,
    {
      facets: true,
    },
  )
  model.turned(
    [right, front, drum - 0.6],
    [
      [0, radius],
      [dome - drum - 1.4, radius],
    ],
    32,
    GOLD,
  )
  model.turned(
    [right, front, dome - 2],
    [
      [0, radius + 0.05],
      [1.1, radius + 0.05],
    ],
    32,
    NAVY,
  )
  model.turned(
    [right, front, dome - 0.9],
    [
      [0, radius + 0.14],
      [0.9, radius + 0.14],
    ],
    32,
    GOLD_DARK,
  )
  addDome(model, [right, front, dome], {
    ...{ radius: radius + 0.12, high: tip - dome, stuff: GOLD, sides: 40 },
    ...{ belly: 1.1, shoulder: 0.6, finial: 3.2 },
  })
}

function addBlueDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const { wall } = UP
  model.turned(
    [right, front, wall - 0.6],
    [
      [0, radius],
      [3.4, radius],
    ],
    32,
    FLOWERS,
  )
  model.turned(
    [right, front, wall + 2.8],
    [
      [0, radius + 0.12],
      [0.7, radius + 0.12],
    ],
    32,
    BORDER,
    {
      motifs: 46,
    },
  )
  addDome(model, [right, front, wall + 3.5], {
    ...{ radius: radius + 0.1, high: 7.4, stuff: tiles('vines', BLUE, 1.3), motifs: 28, sides: 40 },
    ...{ belly: 1.06, shoulder: 0.62, finial: 2 },
  })
}

/** Tiles up to the balcony, and gold from there to the top. */
function addMinaret(model: Shaper, near: Shaper, [right, front]: readonly [number, number]): void {
  const balcony = addStages(
    model,
    [right, front, UP.wall - 1],
    [
      { high: 2, foot: 2, stuff: EDGE },
      { high: 7.4, foot: 1.7, head: 1.62, stuff: GLAZED },
      { high: 0.4, foot: 1.75, stuff: BORDER },
    ],
    20,
  )
  addHoneycomb(
    near,
    [right, front, balcony],
    { from: 1.62, to: 2.4, high: 1.7, rows: 3, around: 14 },
    GOLD,
    GOLD_DARK,
  )
  model.turned(
    [right, front, balcony],
    [
      [0, 1.55],
      [1.7, 2.3],
    ],
    20,
    GOLD_DARK,
  )
  const top = addStages(
    model,
    [right, front, balcony + 1.7],
    [
      { high: 1.05, foot: 2.42, stuff: GOLD },
      { high: 5, foot: 1.2, head: 1.12, stuff: GOLD },
      { high: 0.35, foot: 1.36, stuff: GOLD_DARK },
    ],
    20,
  )
  model.turned(
    [right, front, top],
    [
      [0, 1.2],
      [0.6, 1.3],
      [1.2, 1.12],
      [1.9, 0.55],
      [2.4, 0],
    ],
    18,
    GOLD,
  )
  addFinial(model, [right, front, top + 2.35], Math.max(1.4, UP.tower - top - 2.35))
}

/** The four small golden towers on the roof around the domes. */
function addTurret(model: Shaper, [right, front]: readonly [number, number]): void {
  const top = addStages(
    model,
    [right, front, UP.wall - 0.6],
    [
      { high: 5.6, foot: 0.72, stuff: GLAZED },
      { high: 0.3, foot: 0.86, stuff: GOLD_DARK },
      { high: 2.4, foot: 0.62, stuff: GOLD },
    ],
    12,
  )
  model.turned(
    [right, front, top],
    [
      [0, 0.68],
      [0.5, 0.74],
      [1.1, 0.42],
      [1.6, 0],
    ],
    12,
    GOLD,
  )
  addFinial(model, [right, front, top + 1.55], 1)
}
