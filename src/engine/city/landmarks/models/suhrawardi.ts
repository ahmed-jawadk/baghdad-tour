import { Facade, facadesOf } from '../kit/facade.ts'
import { addGraves, addTombHouse } from '../kit/graves.ts'
import { addNicheCone, type NicheRow } from '../kit/niche-cone.ts'
import { domeRings, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDrum,
  addFinial,
  addHoneycomb,
  addParapet,
  addRibbed,
  addStages,
  archedOpening,
  DARK_ROOM,
  standBefore,
} from '../kit/parts.ts'
import { Shaper } from '../kit/shaper.ts'
import { brick, carved, smooth, tiles } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const CONE = brick('#b3937c', 0.4)
const BRICK = brick('#bd9a73', 0.3)
const EDGE = brick('#cbab82', 0.62)
const RIBS = brick('#c0966c', 0.5)
const RELIEF = carved('#c2a077', 0.5)
const SHADE = brick('#8a6a4a', 0.2)
const DOME = smooth('#c9b591')
const ROOF = smooth('#bfa681')
const WOOD = smooth('#5a3d27')
const GREEN = smooth('#2f6b52')
const IRON = smooth('#34322e')
const TURQUOISE = '#3f9484'
const GLAZED = tiles('diamonds', TURQUOISE, 0.95)
const BORDER = tiles('border', TURQUOISE, 0.7)

/** The square block under the cone, its octagon and its rows, from the photos of 2017 and 1924. */
const TOMB = { half: 3.7, high: 7.7, drum: 1.7, across: 2.72 } as const
const ROWS: readonly NicheRow[] = [
  { high: 1.25, radius: 2.5, around: 16 },
  { high: 1.45, radius: 2.3, around: 16 },
  { high: 1.3, radius: 2.14, around: 16 },
  { high: 1.3, radius: 1.98, around: 16 },
  { high: 1.2, radius: 1.84, around: 16 },
  { high: 1.15, radius: 1.68, around: 16 },
  { high: 1.15, radius: 1.5, around: 16, tips: 8 },
  { high: 1.1, radius: 1.26, around: 8 },
  { high: 1.05, radius: 0.99, around: 8 },
  { high: 0.9, radius: 0.77, around: 8 },
  { high: 0.8, radius: 0.5, around: 8 },
]

/**
 * World metres. The minaret is not on the map. Its place follows from two photos that look at the cone and the minaret
 * from different sides. See docs/research/landmark-models.md.
 */
const MINARET = {
  ...{ x: -610.6, y: 2532.2 },
  ...{
    foot: 1.6,
    shaft: 12.1,
    band: 13.6,
    balcony: 15.9,
    rail: 17.1,
    neck: 22,
    cap: 22.4,
    tip: 24.5,
  },
} as const

const HALL = { mosque: 5, tomb: 6, annex: 3.5 } as const

/**
 * Part of مقبرة الشيخ عمر next to the shrine, in world metres. Its outline on the map goes on to the south and the east,
 * but graves far from the streets are seen by nobody.
 */
const CEMETERY: readonly number[] = [
  ...[-586, 2532, -583, 2572, -556, 2598, -524, 2562, -548, 2510],
  ...[-590, 2462, -622, 2474, -630, 2500, -616, 2506, -600, 2492],
]

/** مرقد الشيخ عمر السهروردي: a thin cone of bare brick, and a colourful minaret above the courtyard of its mosque. */
export const buildSuhrawardi: ModelBuilder = (site, { main, near }) => {
  // The hall of the tomb. Its corner to the south is where the cone stands on the photos of 1924.
  const ground = outlineOf(site, 1)
  const model = standOn(ground, [-1, -1], main)
  const own = model.localRing(ground)
  const { right, front } = extentOf(own)
  const tomb = model.at(right - TOMB.half, front - TOMB.half)
  addTomb(tomb, tomb.into(near))

  const outlines = [0, 2, 3, 4].map((part) => outlineOf(site, part))
  const [mosque = [], ...annexes] = outlines
  addHall(model, own, HALL.tomb)
  addDomes(model, tomb, own)
  addHall(model, model.localRing(mosque), HALL.mosque)
  addPortal(model, model.localRing(mosque))
  for (const annex of annexes) addHall(model, model.localRing(annex), HALL.annex)
  const minaret = new Shaper(main, MINARET.x, MINARET.y, model.turn)
  addMinaret(minaret, minaret.into(near))

  const houses = site.shapes.slice(5).map((_, i) => outlineOf(site, i + 5))
  return [
    blockOf(tomb, [-TOMB.half, -TOMB.half, TOMB.half, TOMB.half], -0.5, TOMB.high),
    roundOf(tomb, [0, 0], TOMB.across, TOMB.high, 22),
    { ring: ground, foot: -0.5, top: HALL.tomb },
    { ring: mosque, foot: -0.5, top: HALL.mosque },
    ...annexes.map((ring) => ({ ring, foot: -0.5, top: HALL.annex })),
    roundOf(minaret, [0, 0], MINARET.foot, -0.5, MINARET.tip),
    ...houses.map((ring) => addTombHouse(model, ring)),
    ...addGraves(model, {
      ring: model.localRing(CEMETERY),
      around: [ground, ...outlines, ...houses].map((ring) => model.localRing(ring)),
      ...{ gap: 1.5, full: 0.62, seed: 1234 },
    }),
  ]
}

/** A square block, an octagon with a window in every second side, and the cone. */
function addTomb(tomb: Shaper, near: Shaper): void {
  const { half, high, drum, across } = TOMB
  const ring = [-half, half, half, half, half, -half, -half, -half]
  tomb.plate([ring], high, ROOF)
  for (const wall of facadesOf(tomb, ring)) {
    const middle = wall.length / 2
    const window: Arch = { middle, width: 0.8, foot: 3.2, spring: 4, top: 4.5 }
    wall.wall(
      rectangle(0, -0.4, wall.length, high),
      [archedOpening(window, 0.35, EDGE, DARK_ROOM)],
      BRICK,
    )
    addParapet(wall, high - 0.2, 0.3, EDGE, 0.07)
  }
  addDrum(tomb, [0, 0], across, 8, (side, i) => {
    const shape: Arch = {
      ...{ middle: side.length / 2, width: 1.55, foot: high + 0.1, spring: high + 0.55 },
      ...{ top: high + 1.45 },
    }
    side.wall(
      rectangle(0, high, side.length, high + drum),
      [archedOpening(shape, 0.14, CONE, i % 2 ? CONE : EDGE)],
      CONE,
    )
    if (i % 2 === 0)
      side.sheet(
        [rectangle(shape.middle - 0.28, high + 0.2, shape.middle + 0.28, high + 1.1)],
        GREEN,
        -0.12,
      )
  })
  // The step from the octagon to the first row of niches.
  tomb.turned(
    [0, 0, high + drum],
    [
      [0, across + 0.05],
      [0.02, 1.9],
    ],
    8,
    CONE,
  )
  const top = addNicheCone(tomb, near, [0, 0, high + drum], {
    ...{ rows: ROWS, stuff: CONE, round: 0.16, arched: 0.5 },
  })
  tomb.turned(
    [0, 0, top - 0.06],
    [
      [0, 0.38],
      [0.12, 0.3],
      [0.2, 0.02],
    ],
    12,
    CONE,
  )
  addFinial(tomb, [0, 0, top + 0.05], 1.3, IRON)
}

/** A low building of brick with sunken pointed arches, each around a small window. */
function addHall(model: Shaper, ring: readonly number[], high: number): void {
  model.plate([ring], high, ROOF)
  for (const wall of facadesOf(model, ring)) {
    const { length } = wall
    const bays = length < 2.6 ? 0 : Math.max(1, Math.round(length / 3.3))
    const wide = length / (bays || 1)
    const arches = Array.from({ length: bays }, (_, i): Arch => ({
      ...{ middle: (i + 0.5) * wide, width: Math.min(2.2, wide * 0.66), foot: 0.5 },
      ...{ spring: high * 0.5, top: high * 0.74 },
    }))
    wall.wall(
      rectangle(0, -0.4, length, high),
      arches.map((shape) => archedOpening(shape, 0.22, EDGE, BRICK)),
      BRICK,
    )
    for (const { middle, spring } of arches)
      wall.sheet(
        [rectangle(middle - 0.35, spring - 0.9, middle + 0.35, spring + 0.1)],
        DARK_ROOM,
        -0.19,
      )
    wall.raised([rectangle(0, high * 0.84, length, high * 0.84 + 0.14)], 0, 0.06, EDGE)
    addParapet(wall, high - 0.15, 0.4, EDGE, 0.08)
  }
}

/** Two flat domes of plaster beside the cone. Only the photos of 1924 show them from above. */
function addDomes(model: Shaper, tomb: Shaper, ring: readonly number[]): void {
  const { left, back } = extentOf(ring)
  const [right, front] = model.local(tomb.x, tomb.y)
  const spots = [
    { at: [(left + right) / 2 - 1.5, front - 1.2], radius: 3.1 },
    { at: [right - 0.2, (front + back) / 2 - 0.6], radius: 2.3 },
  ] as const
  for (const { at, radius } of spots) {
    model.turned([at[0], at[1], HALL.tomb - 0.05], domeRings(radius, radius * 0.66), 28, DOME)
    addFinial(model, [at[0], at[1], HALL.tomb + radius * 0.66 - 0.08], 0.8, IRON)
  }
}

/** The door to the street, in the middle of its longest wall. */
function addPortal(model: Shaper, ring: readonly number[]): void {
  const [street] = facadesOf(model, ring).sort((a, b) => b.length - a.length)
  if (!street) return
  const [wide, out, high] = [5.2, 0.7, 6.9]
  const gate = standBefore(model, street, street.length * 0.42, wide, out)
  const outline = rectangle(0, -0.4, wide, high)
  const shape: Arch = { middle: wide / 2, width: 2.9, foot: -0.3, spring: 3.1, top: 4.9 }
  gate.wall(outline, [archedOpening(shape, out, EDGE, WOOD)], BRICK)
  gate.edge(outline, -1.1, 0, BRICK)
  const [from, to] = [gate.place(wide, 0, -1.1), gate.place(0, 0, -1.1)]
  const back = new Facade(model, [from[0], from[1]], [to[0], to[1]])
  back.wall(rectangle(0, HALL.mosque - 0.4, wide, high), [], BRICK)
  addArchFrame(gate, shape, 0.22, 0.08, EDGE)
  gate.raised([rectangle(0.5, 5.4, wide - 0.5, 6.3)], 0, 0.06, RELIEF)
  gate.raised([rectangle(0, high - 0.3, wide, high + 0.1)], -1.1, 0.14, EDGE)
}

/** Round, with slanting patterns of glazed brick, a gallery on rows of niches, and a cap of bare ribs. */
function addMinaret(model: Shaper, near: Shaper): void {
  const { foot, shaft, band, balcony, rail, neck, cap, tip } = MINARET
  model.box([0, 0, -0.4], [foot * 2, foot * 2, 5.2], BRICK)
  const comb = addStages(
    model,
    [0, 0, 4.8],
    [
      { high: shaft - 4.8, foot: 1.58, head: 1.54, stuff: GLAZED },
      { high: band - shaft, foot: 1.58, stuff: BORDER },
    ],
    24,
  )
  addHoneycomb(
    near,
    [0, 0, comb],
    { from: 1.6, to: 2.42, high: balcony - comb, rows: 3, around: 16 },
    EDGE,
    SHADE,
  )
  model.turned(
    [0, 0, comb],
    [
      [0, 1.5],
      [balcony - comb, 2.3],
    ],
    24,
    RIBS,
  )
  const top = addStages(
    model,
    [0, 0, balcony],
    [
      { high: rail - balcony, foot: 2.48, stuff: BORDER },
      { high: neck - rail - 0.9, foot: 1.36, head: 1.33, stuff: GLAZED },
      { high: 0.5, foot: 1.38, stuff: smooth('#d8cdb8') },
      { high: 0.4, foot: 1.38, stuff: BORDER },
    ],
    24,
  )
  addRibbed(
    model,
    [0, 0, top],
    [
      [0, 1.38],
      [cap - neck, 1.52],
      [0.9, 1.5],
      [1.5, 1.16],
      [2.05, 0.6],
      [tip - neck, 0.06],
    ],
    { ribs: 20, deep: 0.12, stuff: RIBS },
  )
  addFinial(model, [0, 0, tip - 0.05], 1.6, IRON)
}
