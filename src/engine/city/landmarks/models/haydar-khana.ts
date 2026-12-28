import { Facade, facadesOf, type Opening } from '../kit/facade.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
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
} from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, carved, smooth, tiles, upright } from '../kit/stuff.ts'
import { outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#c5a673', 0.25)
const EDGE = brick('#d2b583', 0.7)
const CARVED = carved('#bd9f6c', 0.62)
const WOOD = smooth('#6b4127')
const ROOF = smooth('#bfae92')
const TURQUOISE = '#17808f'
const VINES = tiles('vines', TURQUOISE, 1.35)
const FLOWERS = tiles('flowers', '#2b8f98', 1.1)
const YELLOW = tiles('flowers', '#d9a93a', 0.7)
const BORDER = tiles('border', TURQUOISE, 0.85)
const NAVY = tiles('plain', '#24366f', 1)
const PALE = tiles('plain', TURQUOISE, 1)

/** The long hall between the mosque and the street. */
const HALL = 6.6
/** Read from the photo of 1932, where the large dome (14.8 m on the map) gives the scale. */
const UP = { roof: 8, drum: 10.9, bands: 14.6, dome: 16.2, tip: 25.4 } as const

/** جامع الحيدر خانة: its turquoise dome closes the view along شارع الرشيد. */
export const buildHaydarKhana: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-1, -1], main)
  const own = model.localRing(ring)
  model.prism([own], -0.4, UP.roof, BRICK, ROOF)
  for (const wall of facadesOf(model, own)) {
    if (wall.length < 4) continue
    addWall(wall)
  }
  const [large, ...small] = site.rounds.map((r) => ({ ...r, at: model.local(r.x, r.y) }))
  if (!large) throw new Error('The dome of Haydar Khana is not on the map')
  addMainDome(model, large.at, large.radius)
  for (const { at, radius } of small) addSmallDome(model, at, radius)
  // The minaret is not on the map. In the photo of 1932 it stands behind the southern small dome.
  const [south] = [...small].sort((a, b) => b.at[0] - a.at[0])
  const minaret: [number, number] = [(south?.at[0] ?? 9) + 1.2, (south?.at[1] ?? 0) + 5]
  addMinaret(model, model.into(near), minaret)
  const street = outlineOf(site, 1)
  addStreetHall(model, model.localRing(street), large.at)
  return [
    { ring, foot: -0.5, top: UP.roof },
    { ring: street, foot: -0.5, top: HALL },
    roundOf(model, large.at, large.radius, UP.roof, UP.tip),
    roundOf(model, minaret, 1.2, UP.roof, 23),
  ]
}

/** Flat arches between pilasters with brick cut into diamonds, below a dark blue band. */
function addWall(wall: Facade): void {
  const { roof } = UP
  const bays = Math.max(1, Math.round(wall.length / 4.4))
  const wide = wall.length / bays
  wall.raised([rectangle(0, roof - 1.15, wall.length, roof - 0.35)], 0, 0.1, NAVY)
  addParapet(wall, roof - 0.35, 0.75, EDGE)
  for (let bay = 0; bay < bays; bay++) {
    const middle = (bay + 0.5) * wide
    const shape: Arch = {
      ...{ middle, width: wide - 1.5, foot: 3.1, spring: 4.4, top: 5.9 },
    }
    wall.raised([arch(shape)], 0, 0.05, CARVED)
    addArchFrame(wall, shape, 0.2, 0.13, EDGE)
    wall.box(bay * wide, 0, 0, [0.62, 0.2, roof - 1.15], CARVED)
  }
  wall.box(wall.length, 0, 0, [0.62, 0.2, roof - 1.15], CARVED)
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
  ring(bands, 0.18, 0.16, PALE)
  ring(bands + 0.18, 0.62, 0.08, NAVY)
  ring(bands + 0.8, 0.8, 0.16, BORDER, 52)
  addDome(model, [right, front, dome], {
    ...{ radius: radius + 0.1, high: tip - dome, stuff: VINES, motifs: 34, sides: 56 },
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
    BORDER,
    { motifs: 24 },
  )
  addDome(model, [right, front, roof + 2.1], {
    ...{ radius: radius + 0.12, high: radius * 1.15, stuff: VINES, motifs: 13, sides: 28 },
    finial: 1.3,
  })
}

function addMinaret(model: Shaper, near: Shaper, [right, front]: readonly [number, number]): void {
  const glazed = tiles('diamonds', TURQUOISE, 0.55)
  const at = addStages(
    model,
    [right, front, UP.roof - 0.2],
    [
      { high: 1.2, foot: 1.35, stuff: EDGE },
      { high: 6.4, foot: 1.12, head: 1.05, stuff: glazed },
      { high: 0.35, foot: 1.15, stuff: PALE },
    ],
    20,
  )
  addHoneycomb(
    near,
    [right, front, at],
    { from: 1.08, to: 1.8, high: 1.3, rows: 3, around: 14 },
    EDGE,
    FLOWERS,
  )
  model.turned(
    [right, front, at],
    [
      [0, 1.05],
      [1.3, 1.7],
    ],
    18,
    BRICK,
  )
  const top = addStages(
    model,
    [right, front, at + 1.3],
    [
      { high: 0.95, foot: 1.82, stuff: BORDER },
      { high: 3.3, foot: 0.82, head: 0.78, stuff: glazed },
      { high: 0.3, foot: 0.95, stuff: PALE },
    ],
    18,
  )
  model.turned(
    [right, front, top],
    [
      [0, 0.9],
      [0.5, 0.97],
      [1, 0.72],
      [1.5, 0.3],
      [1.8, 0],
    ],
    16,
    PALE,
  )
  addFinial(model, [right, front, top + 1.75], 1.3)
}

/** Along شارع الرشيد stands a long hall with blind arches. Seen from the street, its tall gate is left of the dome. */
function addStreetHall(
  model: Shaper,
  own: readonly number[],
  dome: readonly [right: number, front: number],
): void {
  model.prism([own], -0.4, HALL, BRICK, ROOF)
  const walls = facadesOf(model, own)
  const [street] = [...walls].sort((a, b) => b.length - a.length)
  for (const wall of walls) {
    wall.raised([rectangle(0, HALL - 1, wall.length, HALL - 0.35)], 0, 0.1, NAVY)
    addParapet(wall, HALL - 0.35, 0.6, EDGE)
  }
  if (!street) return
  const [startRight, startFront] = street.place(0, 0, 0)
  const [nextRight, nextFront] = street.place(1, 0, 0)
  const domeAlong =
    (dome[0] - startRight) * (nextRight - startRight) +
    (dome[1] - startFront) * (nextFront - startFront)
  const gate = Math.max(0.3, domeAlong - GATE.beforeDome - GATE.wide / 2)
  const bays = Math.max(1, Math.round(street.length / 4.2))
  const wide = street.length / bays
  for (let bay = 0; bay < bays; bay++) {
    const middle = (bay + 0.5) * wide
    if (middle > gate - wide / 2 && middle < gate + GATE.wide + wide / 2) continue
    const shape: Arch = { middle, width: wide - 1.5, foot: 2.4, spring: 3.4, top: 4.7 }
    street.raised([arch(shape)], 0, 0.05, CARVED)
    addArchFrame(street, shape, 0.2, 0.13, EDGE)
    for (const x of [bay * wide, (bay + 1) * wide])
      street.box(x, 0, 0, [0.6, 0.2, HALL - 1], CARVED)
  }
  addGate(model, street, gate)
}

/** `beforeDome` is the distance between the middle of the gate and the middle of the dome, from the photo of 1952. */
const GATE = { wide: 7.4, high: 11.6, out: 0.5, beforeDome: 11.5 } as const

/** A wall of tiles above a pointed arch. */
function addGate(model: Shaper, street: Facade, along: number): void {
  const { wide, high, out } = GATE
  const [from, to] = [street.place(along, 0, out), street.place(along + wide, 0, out)]
  const gate = new Facade(model, [from[0], from[1]], [to[0], to[1]])
  const middle = wide / 2
  const door: Arch = { middle, width: 3.9, foot: -0.3, spring: 3, top: 5.3 }
  gate.wall(
    rectangle(0, -0.4, wide, high),
    [archedOpening(door, 1.25, tiles('flowers', TURQUOISE, 0.8), FLOWERS)],
    YELLOW,
  )
  // The gate is a thick wall that rises above the hall, so it has sides and a back too.
  gate.edge(rectangle(0, -0.4, wide, high), -2.4, 0, BRICK)
  const [left, right] = [gate.place(wide, 0, -2.4), gate.place(0, 0, -2.4)]
  new Facade(model, [left[0], left[1]], [right[0], right[1]]).wall(
    rectangle(0, HALL - 1, wide, high),
    [],
    BRICK,
  )
  addArchFrame(gate, door, 0.34, 0.12, tiles('border', TURQUOISE, 0.6))
  // The door itself, and a panel of flowers above the arch, framed by a border.
  const leaf = arch({ middle, width: 2, foot: -0.3, spring: 2.3, top: 2.9, style: 'segment' })
  gate.sheet([leaf], WOOD, -1.2)
  const panel = rectangle(1.1, 6.6, wide - 1.1, high - 1.35)
  gate.raised([panel], 0, 0.05, tiles('flowers', TURQUOISE, 1.3))
  for (const x of [0.45, wide - 0.45])
    gate.raised([rectangle(x - 0.45, 0, x + 0.45, high)], 0, 0.14, upright(TURQUOISE, x, 0.9))
  gate.raised([rectangle(0.9, high - 1.05, wide - 0.9, high - 0.3)], 0, 0.1, NAVY)
  gate.raised([rectangle(0, high - 0.3, wide, high + 0.1)], -2.4, 0.2, EDGE)
}
