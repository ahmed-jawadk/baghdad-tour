import { Facade, facadesOf, type Opening } from '../kit/facade.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addDrum,
  addFinial,
  addHoneycomb,
  addParapet,
  addRibbed,
  addStages,
  archedOpening,
  DARK_GLASS,
  DARK_ROOM,
  standBefore,
} from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, carved, smooth, stone, tiles, upright, woven } from '../kit/stuff.ts'
import { outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#c5a673', 0.25)
const EDGE = brick('#d2b583', 0.7)
const CARVED = carved('#bd9f6c', 0.62)
const WOVEN = woven('#c9aa76', 0.34)
const SHADE = brick('#9a7d50', 0.3)
const WOOD = smooth('#50321f')
const ROOF = smooth('#bfae92')
const PLINTH = stone('#ddd2c0')
const TURQUOISE = '#1f97a8'
/** Large scrolls. The number around a dome must be a whole one, so `motifs` below is a multiple of this. */
const SCROLL = 1.9
const VINES = tiles('vines', TURQUOISE, SCROLL)
const FLOWERS = tiles('flowers', '#2b8f98', 1.1)
const YELLOW = tiles('garden', '#dcaa3a', 0.8)
const BORDER = tiles('border', TURQUOISE, 0.85)
const NAVY = tiles('plain', '#24366f', 1)
const PALE = tiles('plain', TURQUOISE, 1)
/** Glazed flowers between the bricks, around the arches of the courtyard side. */
const INLAID = tiles('garden', '#c5a673', 0.7)

/** The long wall between the mosque and the street. */
const HALL = 6.2
/** Read from the photo of 1932, where the large dome (14.8 m on the map) gives the scale. */
const UP = { roof: 8, drum: 10.9, bands: 14.6, dome: 16.4, tip: 25.4 } as const
/** Read from the photo of the courtyard, where the roof gives the scale. */
const MINARET = { base: 8.3, shaft: 15, balcony: 17, neck: 17.8, cap: 21, tip: 22.4 } as const

/** جامع الحيدر خانة: its turquoise dome closes the view along شارع الرشيد. */
export const buildHaydarKhana: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-1, -1], main)
  const own = model.localRing(ring)
  model.prism([own], -0.4, UP.roof, BRICK, ROOF)
  const walls = facadesOf(model, own)
  for (const wall of walls) if (wall.length > 4) addWall(wall)
  const [large, ...small] = site.rounds.map((r) => ({ ...r, at: model.local(r.x, r.y) }))
  if (!large) throw new Error('The dome of Haydar Khana is not on the map')
  addMainDome(model, large.at, large.radius)
  for (const { at, radius } of small) addSmallDome(model, at, radius)

  // The minaret is not on the map. Every photo of the courtyard shows it on the northern corner.
  const corners = walls.map((wall) => wall.place(0, 0, 0))
  const [north] = corners.sort((a, b) => a[0] + a[1] - b[0] - b[1])
  const minaret: [number, number] = [(north?.[0] ?? 0) + 0.7, (north?.[1] ?? 0) + 0.7]
  addMinaret(model, model.into(near), minaret)

  // The gate of flowers is the first thing on the side street, right behind the southern corner.
  const [side] = walls
    .filter((wall) => wall.length > 15)
    .sort((a, b) => b.place(b.length / 2, 0, 0)[0] - a.place(a.length / 2, 0, 0)[0])
  if (side) addFlowerGate(model, side)

  const street = outlineOf(site, 1)
  addStreetWall(model, model.localRing(street), large.at)
  return [
    { ring, foot: -0.5, top: UP.roof },
    { ring: street, foot: -0.5, top: HALL },
    roundOf(model, large.at, large.radius, UP.roof, UP.tip),
    roundOf(model, minaret, 1.55, -0.5, MINARET.tip),
  ]
}

/** Tall niches with pointed arches, and glazed flowers in the brick around them. */
function addWall(wall: Facade): void {
  const { roof } = UP
  const bays = Math.max(1, Math.round(wall.length / 4.6))
  const wide = wall.length / bays
  wall.raised([rectangle(0, roof - 0.75, wall.length, roof - 0.35)], 0, 0.1, CARVED)
  addParapet(wall, roof - 0.35, 0.75, EDGE)
  for (let bay = 0; bay < bays; bay++) {
    const middle = (bay + 0.5) * wide
    const shape: Arch = { middle, width: wide - 1.9, foot: 0.4, spring: 4.6, top: 6.5 }
    wall.raised(
      [rectangle(middle - wide / 2 + 0.5, 0.4, middle + wide / 2 - 0.5, 6.95), arch(shape)],
      0,
      0.12,
      INLAID,
    )
    addArchFrame(wall, shape, 0.16, 0.2, PALE)
    // A door or a window below, and a small window in the arch.
    const low = arch({ middle, width: wide * 0.34, foot: 0.4, spring: 2.5, top: 3.1 })
    wall.sheet([low], DARK_ROOM, 0.03)
    wall.sheet(
      [arch({ middle, width: wide * 0.26, foot: 4.2, spring: 5.1, top: 5.7 })],
      DARK_GLASS,
      0.03,
    )
    wall.box(bay * wide, 0, 0, [0.8, 0.26, roof - 0.75], BRICK)
  }
  wall.box(wall.length, 0, 0, [0.8, 0.26, roof - 0.75], BRICK)
}

function addMainDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const { roof, drum, bands, dome, tip } = UP
  // Three broad steps of brick lead from the square hall to the round drum.
  for (const [i, extra] of [1.9, 1.1, 0.3].entries())
    model.turned(
      [right, front, roof + i * 0.98],
      [
        [0, radius + extra],
        [0.98, radius + extra],
        [0.981, radius - 1],
      ],
      8,
      BRICK,
      { facets: true, from: Math.PI / 8 },
    )
  const sides = 24
  addDrum(model, [right, front], radius, sides, (side, i) => {
    const middle = side.length / 2
    const window: Arch = {
      ...{ middle, width: 1.25, foot: drum + 0.55, spring: drum + 2.2, top: drum + 3 },
    }
    const openings: Opening[] = i % 3 === 0 ? [archedOpening(window, 0.45, EDGE, DARK_GLASS)] : []
    const outline = rectangle(0, drum - 0.4, side.length, bands)
    side.wall(outline, openings, i % 3 === 0 ? BRICK : i % 3 === 1 ? YELLOW : FLOWERS)
    if (i % 3 !== 1) return
    side.raised([arch({ ...window, width: 0.95 })], 0, 0.03, FLOWERS)
  })
  const ring = (up: number, high: number, out: number, stuff: typeof NAVY, motifs?: number): void =>
    model.turned(
      [right, front, up],
      [
        [0, radius],
        [0, radius + out],
        [high, radius + out],
        [high, radius],
      ],
      48,
      stuff,
      { motifs },
    )
  ring(bands, 0.16, 0.16, PALE)
  ring(bands + 0.16, 0.56, 0.08, NAVY)
  ring(bands + 0.72, 0.38, 0.12, BORDER, 60 * 0.85)
  ring(bands + 1.1, 0.7, 0.16, YELLOW, 58 * 0.8)
  addDome(model, [right, front, dome], {
    ...{ radius: radius + 0.1, high: tip - dome, stuff: VINES, motifs: 24 * SCROLL, sides: 56 },
    ...{ belly: 1.05, shoulder: 0.66, finial: 2.6 },
  })
}

function addSmallDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const { roof } = UP
  model.turned(
    [right, front, roof],
    [
      [0, radius + 0.15],
      [1.7, radius + 0.1],
    ],
    24,
    FLOWERS,
  )
  model.turned(
    [right, front, roof + 1.7],
    [
      [0, radius + 0.18],
      [0.4, radius + 0.18],
    ],
    24,
    YELLOW,
    { motifs: 22 * 0.8 },
  )
  addDome(model, [right, front, roof + 2.1], {
    ...{ radius: radius + 0.12, high: radius * 1.15, stuff: VINES, motifs: 10 * SCROLL, sides: 28 },
    finial: 1.3,
  })
}

function addMinaret(model: Shaper, near: Shaper, [right, front]: readonly [number, number]): void {
  const { base, shaft, balcony, neck, cap, tip } = MINARET
  const glazed = tiles('diamonds', TURQUOISE, 0.6)
  // Eight sides from the ground up to the roof, covered with glazed diamonds.
  model.turned(
    [right, front, -0.4],
    [
      [0, 1.55],
      [base + 0.1, 1.55],
      [base + 0.4, 1.12],
    ],
    8,
    glazed,
    { facets: true, from: Math.PI / 8 },
  )
  const at = addStages(
    model,
    [right, front, base],
    [
      { high: 0.35, foot: 1.2, stuff: PALE },
      { high: shaft - base - 1.15, foot: 1.1, head: 1.03, stuff: glazed },
      { high: 0.55, foot: 1.1, stuff: YELLOW },
      { high: 0.25, foot: 1.14, stuff: PALE },
    ],
    20,
  )
  addHoneycomb(
    near,
    [right, front, at],
    { from: 1.08, to: 1.66, high: balcony - shaft, rows: 4, around: 14 },
    EDGE,
    PALE,
  )
  model.turned(
    [right, front, at],
    [
      [0, 1.05],
      [balcony - shaft, 1.56],
    ],
    18,
    BRICK,
  )
  const top = addStages(
    model,
    [right, front, balcony],
    [
      { high: neck - balcony, foot: 1.68, stuff: BORDER },
      { high: cap - neck - 0.7, foot: 0.84, head: 0.8, stuff: tiles('diamonds', TURQUOISE, 1.05) },
      { high: 0.7, foot: 0.88, stuff: YELLOW },
    ],
    18,
  )
  addRibbed(
    model,
    [right, front, top],
    [
      [0, 0.86],
      [0.3, 1.02],
      [0.62, 1.02],
      [0.95, 0.8],
      [1.22, 0.42],
      [tip - cap, 0.05],
    ],
    { ribs: 18, deep: 0.13, stuff: tiles('plain', '#3fae9f', 1) },
  )
  addFinial(model, [right, front, tip - 0.05], 1.3)
}

/** Along شارع الرشيد runs a long wall with blind arches above a plinth of stone. Its gate is below the dome. */
function addStreetWall(
  model: Shaper,
  own: readonly number[],
  dome: readonly [right: number, front: number],
): void {
  model.prism([own], -0.4, HALL, BRICK, ROOF)
  const walls = facadesOf(model, own)
  const [street] = [...walls].sort((a, b) => b.length - a.length)
  for (const wall of walls) {
    wall.raised([rectangle(0, HALL - 1.15, wall.length, HALL - 0.35)], 0, 0.08, NAVY)
    if (wall !== street) addPlinth(wall, 0, wall.length)
    addParapet(wall, HALL - 0.35, 0.5, EDGE, 0.2)
  }
  if (!street) return
  const [startRight, startFront] = street.place(0, 0, 0)
  const [nextRight, nextFront] = street.place(1, 0, 0)
  const domeAlong =
    (dome[0] - startRight) * (nextRight - startRight) +
    (dome[1] - startFront) * (nextFront - startFront)
  const gate = domeAlong - GATE.beforeDome - GATE.wide / 2
  for (const [from, to] of [
    [0, gate],
    [gate + GATE.wide, street.length],
  ] as const) {
    addPlinth(street, from, to)
    addBlindArches(street, from, to)
  }
  addStreetGate(model, street, gate)
}

/** Height of the pale stone at the foot of the street wall. People who stand in front of it are about as high. */
const PLINTH_HIGH = 1.6

const addPlinth = (wall: Facade, from: number, to: number): void =>
  wall.raised([rectangle(from, -0.4, to, PLINTH_HIGH)], 0, 0.24, PLINTH)

/** Between two places on the wall: pilasters of cut brick, and an arch of zigzag brick in every bay. */
function addBlindArches(street: Facade, from: number, to: number): void {
  const bays = Math.max(1, Math.round((to - from) / 3.6))
  const wide = (to - from) / bays
  for (let bay = 0; bay < bays; bay++) {
    const middle = from + (bay + 0.5) * wide
    const shape: Arch = { middle, width: wide - 1.1, foot: 2.75, spring: 3.05, top: 4.35 }
    street.raised([arch(shape)], 0, 0.03, WOVEN)
    addArchFrame(street, shape, 0.14, 0.1, EDGE)
    // Every second bay has three small arches near the ground.
    if (bay % 2 === 0)
      for (const step of [-0.7, 0, 0.7])
        street.sheet(
          [arch({ middle: middle + step, width: 0.46, foot: 1.75, spring: 2.05, top: 2.45 })],
          SHADE,
          0.04,
        )
  }
  for (let bay = 0; bay <= bays; bay++)
    street.box(from + bay * wide, PLINTH_HIGH, 0, [0.62, 0.18, HALL - 1.15 - PLINTH_HIGH], CARVED)
}

/** `beforeDome` is the distance between the middle of the gate and the middle of the dome, seen from the street. */
const GATE = { wide: 4.6, high: 7, out: 0.65, beforeDome: 1.7 } as const

/** The gate to the street: turquoise tiles between the bricks, and a dark blue panel above a pointed arch. */
function addStreetGate(model: Shaper, street: Facade, along: number): void {
  const { wide, high, out } = GATE
  const gate = standBefore(model, street, along, wide, out)
  const middle = wide / 2
  const door: Arch = { middle, width: 3, foot: -0.3, spring: 2.5, top: 4.1 }
  const outline = rectangle(0, -0.4, wide, high)
  gate.wall(
    outline,
    [archedOpening(door, out - 0.05, EDGE, DARK_ROOM)],
    tiles('diamonds', TURQUOISE, 0.5),
  )
  gate.edge(outline, -1.2, 0, BRICK)
  const back = [gate.place(wide, 0, -1.2), gate.place(0, 0, -1.2)] as const
  new Facade(model, [back[0][0], back[0][1]], [back[1][0], back[1][1]]).wall(
    rectangle(0, HALL - 0.5, wide, high),
    [],
    BRICK,
  )
  addArchFrame(gate, door, 0.2, 0.1, PALE)
  gate.sheet([arch({ middle, width: 2, foot: -0.3, spring: 2, top: 2.7 })], WOOD, 0.08 - out)
  gate.raised([rectangle(0.75, 4.75, wide - 0.75, 5.95)], 0, 0.07, NAVY)
  for (const x of [0.28, wide - 0.28])
    gate.raised([rectangle(x - 0.28, 0, x + 0.28, high)], 0, 0.1, EDGE)
  gate.raised([rectangle(0, high - 0.35, wide, high + 0.1)], -1.2, 0.16, EDGE)
}

/** Read from two photos of the corner. `after` is the distance from the corner to the edge of the gate. */
const FLOWER_GATE = { after: 1.2, wide: 5.6, high: 8.8, out: 1.1 } as const

/** The gate on the side street is covered with blue and pink flowers. */
function addFlowerGate(model: Shaper, side: Facade): void {
  const { after, wide, high, out } = FLOWER_GATE
  const gate = standBefore(model, side, after, wide, out)
  const middle = wide / 2
  const outline = rectangle(0, -0.4, wide, high)
  const flowers = tiles('garden', '#4f9fc0', 0.75)
  const niche: Arch = { middle, width: 3.5, foot: -0.3, spring: 4.6, top: 6.9 }
  gate.wall(outline, [archedOpening(niche, 0.8, flowers, FLOWERS)], flowers)
  gate.edge(outline, -out, 0, BRICK)
  const post = (wide - niche.width) / 2 - 0.3
  for (const x of [0, wide - post])
    gate.raised([rectangle(x, -0.4, x + post, PLINTH_HIGH)], 0, 0.14, PLINTH)
  addArchFrame(gate, niche, 0.3, 0.12, tiles('border', TURQUOISE, 0.5))
  gate.sheet([arch({ middle, width: 2, foot: -0.3, spring: 2.4, top: 3.2 })], WOOD, -0.76)
  for (const x of [0.32, wide - 0.32])
    gate.raised(
      [rectangle(x - 0.32, PLINTH_HIGH, x + 0.32, high)],
      0,
      0.12,
      upright(TURQUOISE, x, 0.64),
    )
  gate.raised([rectangle(0.64, high - 1.15, wide - 0.64, high - 0.45)], 0, 0.1, NAVY)
  gate.raised([rectangle(0, high - 0.35, wide, high)], -out, 0.16, PALE)
}
