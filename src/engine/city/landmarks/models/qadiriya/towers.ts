import { Facade } from '../../kit/facade.ts'
import { addMinaret } from '../../kit/minaret.ts'
import { EDGE, IRON } from '../../kit/old-brick.ts'
import { arch, rectangle, type Arch } from '../../kit/outlines.ts'
import {
  addDrum,
  addFinial,
  addHoneycomb,
  addRibbed,
  archedOpening,
  DARK_ROOM,
  GOLD,
} from '../../kit/parts.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { dial, smooth, tiles } from '../../kit/stuff.ts'
import {
  BRICK_MINARET,
  CORNICE,
  MARBLE,
  PALE_STONE,
  STONE_EDGE,
  STRIPED_MINARET,
  YELLOW_BRICK,
} from './sizes.ts'

type Spot = readonly [right: number, front: number]

const WHITE = smooth('#efeadd')
const TIMBER = smooth('#d9d2c0')
const GREEN = tiles('plain', '#2c7d68', 1)
const SHADOW = smooth('#8f8268')
const SLIT = smooth('#3a342c')

/** In the corner of the courtyard, on a thick foot with eight sides and a white crown. */
export function addBrickMinaret(model: Shaper, near: Shaper, [x, y]: Spot, radius: number): void {
  const wide = radius * 0.95
  const eight = { facets: true, from: Math.PI / 8 } as const
  const piece = (
    foot: number,
    rings: readonly (readonly [number, number])[],
    stuff: typeof MARBLE,
  ) => model.turned([x, y, foot], rings, 8, stuff, eight)
  piece(
    -0.3,
    [
      [0, wide],
      [2, wide],
    ],
    MARBLE,
  )
  piece(
    1.7,
    [
      [0, wide - 0.04],
      [3.7, wide - 0.04],
    ],
    YELLOW_BRICK,
  )
  // Three steps lead out to the crown.
  piece(
    5.35,
    [
      [0, wide],
      [0.25, wide],
      [0.5, wide + 0.18],
      [0.75, wide + 0.18],
      [1, wide + 0.36],
    ],
    CORNICE,
  )
  piece(
    6.35,
    [
      [0, wide + 0.36],
      [0.85, wide + 0.36],
      [0.86, 0.1],
    ],
    CORNICE,
  )
  const plain = [
    [0, 1.8],
    [1.4, 1.76],
  ] as const
  model.turned([x, y, 7.15], plain, 24, YELLOW_BRICK)
  addMinaret(model, near, [x, y], BRICK_MINARET)
}

export const addStripedMinaret = (model: Shaper, near: Shaper, place: Spot): void =>
  addMinaret(model, near, place, STRIPED_MINARET)

/** Measured in two photos of the courtyard and one from below. Only its wide foot is an estimate. */
const STONE = {
  ...{ base: 7, ring: 9.4, comb: 29.1, floor: 34.6, rail: 36.2, cap: 42.2, tip: 45.4 },
  ...{ radius: 2.85, gallery: 3.8, upper: 1.75 },
} as const
export const STONE_TIP = STONE.tip

/** Pale stone: round ribs from the foot to the gallery, a collar of stone rope, and a dark green cap. */
export function addStoneMinaret(model: Shaper, near: Shaper, [x, y]: Spot, foot: number): void {
  const { base, ring, comb, floor, rail, cap, tip, radius, gallery, upper } = STONE
  const eight = { facets: true, from: Math.PI / 8 } as const
  const plinth = [
    [0, foot],
    [base, foot * 0.97],
    [base + 0.01, foot * 1.02],
    [base + 0.4, foot * 1.02],
    [base + 0.41, radius],
  ] as const
  model.turned([x, y, -0.4], plinth, 8, PALE_STONE, eight)
  const drum = [
    [0, radius + 0.5],
    [ring - base, radius + 0.35],
  ] as const
  model.turned([x, y, base], drum, 32, PALE_STONE)
  addRope(model, near, [x, y, ring], radius + 0.3)
  const shaft = [
    [0, radius],
    [comb - ring - 0.3, radius * 0.95],
  ] as const
  addRibbed(model, [x, y, ring + 0.1], shaft, { ribs: 16, deep: 0.1, stuff: PALE_STONE })
  addRope(model, near, [x, y, comb - 0.15], radius + 0.1)
  const from = radius * 0.97
  addHoneycomb(
    near,
    [x, y, comb],
    { from, to: gallery - 0.1, high: floor - comb, rows: 7, around: 28 },
    PALE_STONE,
    SHADOW,
  )
  const cone = [
    [0, from - 0.05],
    [floor - comb, gallery - 0.24],
  ] as const
  model.turned([x, y, comb], cone, 28, PALE_STONE)
  const walk = [
    [0, gallery - 0.06],
    [rail - floor, gallery],
    [rail - floor + 0.01, gallery - 0.25],
    [0.35, gallery - 0.25],
    [0.34, 0.5],
  ] as const
  model.turned([x, y, floor], walk, 36, STONE_EDGE)
  // The upper shaft has eight sides with a flat niche in each of them.
  addDrum(model, [x, y], upper, 8, (side) => {
    const niche: Arch = {
      ...{ middle: side.length / 2, width: side.length * 0.6, foot: floor + 2 },
      ...{ spring: cap - 1.9, top: cap - 1.1 },
    }
    side.wall(
      rectangle(0, floor, side.length, cap),
      [archedOpening(niche, 0.15, STONE_EDGE, PALE_STONE)],
      PALE_STONE,
    )
  })
  const collar = [
    [-0.01, upper - 0.05],
    [0, upper + 0.35],
    [0.3, upper + 0.35],
    [0.31, 0.3],
  ] as const
  model.turned([x, y, cap - 0.05], collar, 24, STONE_EDGE)
  const peel = [
    [0, upper + 0.05],
    [0.5, upper + 0.3],
    [1.4, upper + 0.3],
    [2.2, upper - 0.15],
    [2.8, upper * 0.5],
    [tip - cap - 0.2, 0.05],
  ] as const
  addRibbed(model, [x, y, cap + 0.2], peel, { ribs: 16, deep: 0.16, stuff: GREEN })
  addFinial(model, [x, y, tip - 0.05], 2, IRON)
}

/** A rope of stone around a round shaft. From far away a plain ring stands in for its strands. */
function addRope(
  model: Shaper,
  near: Shaper,
  [x, y, up]: readonly [number, number, number],
  radius: number,
): void {
  const ring = [
    [-0.2, radius - 0.25],
    [-0.12, radius],
    [0.12, radius],
    [0.2, radius - 0.25],
  ] as const
  model.turned([x, y, up], ring, 24, STONE_EDGE)
  const strands = 40
  for (let i = 0; i < strands; i++) {
    const [a, b] = [(i / strands) * Math.PI * 2, ((i + 0.8) / strands) * Math.PI * 2]
    near.rod(
      [x + Math.cos(a) * radius, y + Math.sin(a) * radius, up - 0.17],
      [x + Math.cos(b) * radius, y + Math.sin(b) * radius, up + 0.17],
      0.08,
      STONE_EDGE,
      4,
    )
  }
}

/** Heights of the clock tower, and half of its width there. */
const CLOCK = {
  ...{ base: 6.6, corbel: 16.3, room: 18, balcony: 22.2, lantern: 23.3, roof: 25.3, tip: 26.4 },
  ...{ wide: 2.5, foot: 1.72, head: 1.55, face: 1.75, out: 2.1, reach: 2.65 },
} as const

/** Yellow brick up to a white room with four clocks, a balcony with eight sides, and a small open lantern on top. */
export function addClockTower(model: Shaper, near: Shaper): void {
  const { base, corbel, room, balcony, lantern, roof, tip } = CLOCK
  const { wide, foot, head, face, out, reach } = CLOCK
  model.box([0, 0, -0.3], [wide * 2, wide * 2, base + 0.3], YELLOW_BRICK)
  model.box([0, 0, -0.3], [wide * 2 + 0.16, wide * 2 + 0.16, 2], MARBLE)
  model.box([0, 0, base], [wide * 2 + 0.4, wide * 2 + 0.4, 0.3], CORNICE, { floor: true })
  const shrink = head / foot
  model.box([0, 0, base + 0.3], [foot * 2, foot * 2, corbel - base], YELLOW_BRICK, {
    top: [shrink, shrink],
  })
  model.box([0, 0, corbel + 0.45], [out * 2, out * 2, room - corbel - 0.45], WHITE, { floor: true })
  model.box([0, 0, room - 0.25], [out * 2 + 0.25, out * 2 + 0.25, 0.25], WHITE, { floor: true })
  model.box([0, 0, room], [face * 2, face * 2, balcony - room], WHITE)
  for (let i = 0; i < 4; i++) {
    const turn = (i * Math.PI) / 2
    const side = model.at(0, 0, turn)
    const fine = near.at(0, 0, turn)
    for (const x of [-1.2, -0.4, 0.4, 1.2])
      side.box([x, head + 0.3, corbel], [0.32, 0.6, 0.5], WHITE, { floor: true })
    const wall = new Facade(side, [-face, face], [face, face])
    const middle = (room + balcony) / 2 - 0.15
    wall.disc(face, middle, 1.28, 0, 0.1, WHITE)
    wall.disc(face, middle, 1.14, 0.1, 0.13, dial(face, middle, 1.14))
    addSlits(fine)
    for (const x of [-1.35, 1.35]) {
      const foot2 = [x * 1.03, foot + 0.02, base + 0.4] as const
      near.at(0, 0, turn).rod(foot2, [x * 0.95, head + 0.04, corbel - 0.6], 0.06, EDGE, 4)
    }
  }
  const eight = { facets: true, from: Math.PI / 8 } as const
  const floor = [
    [-0.7, face * 1.1],
    [0, reach],
    [0.25, reach],
    [0.26, 0.2],
  ] as const
  model.turned([0, 0, balcony], floor, 8, TIMBER, eight)
  addBalustrade(model, near, balcony + 0.25, reach - 0.1)
  addLantern(model, { foot: balcony + 0.2, spring: lantern, roof, tip })
}

/** Small openings light the stairs. They stand in groups of four, like a diamond. */
function addSlits(side: Shaper): void {
  const { base, corbel, foot, head } = CLOCK
  for (const up of [8, 10.9, 13.7])
    for (const [x, rise] of [
      [0, 0],
      [-0.35, 0.55],
      [0.35, 0.55],
      [0, 1.1],
    ] as const) {
      const at = up + rise
      const out = foot + ((head - foot) * (at - base - 0.3)) / (corbel - base)
      side.box([x, out + 0.01, at], [0.13, 0.05, 0.42], SLIT)
    }
}

function addBalustrade(model: Shaper, near: Shaper, foot: number, radius: number): void {
  const corner = (i: number, up: number): [number, number, number] => {
    const angle = (i / 8 + 1 / 16) * Math.PI * 2
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, up]
  }
  for (let i = 0; i < 8; i++) {
    model.rod(corner(i, foot + 0.85), corner(i + 1, foot + 0.85), 0.07, WHITE, 4)
    model.rod(corner(i, foot), corner(i, foot + 1.05), 0.1, WHITE, 4)
    const [a, b] = [corner(i, foot), corner(i + 1, foot)]
    for (let k = 1; k < 8; k++) {
      const [x, y] = [a[0] + ((b[0] - a[0]) * k) / 8, a[1] + ((b[1] - a[1]) * k) / 8]
      near.rod([x, y, foot], [x, y, foot + 0.82], 0.045, WHITE, 4)
    }
  }
}

/** Eight arches below a small ribbed dome. */
function addLantern(
  model: Shaper,
  { foot, spring, roof, tip }: { foot: number; spring: number; roof: number; tip: number },
): void {
  addDrum(model, [0, 0], 1.3, 8, (side) => {
    const opening: Arch = {
      ...{ middle: side.length / 2, width: side.length * 0.66, foot: foot + 0.3 },
      ...{ spring: spring + 0.9, top: roof - 0.35, style: 'round' },
    }
    side.wall(
      rectangle(0, foot, side.length, roof),
      [archedOpening(opening, 0.2, WHITE, DARK_ROOM)],
      WHITE,
    )
    side.raised([arch({ ...opening, width: 0.1, foot: foot + 0.3 })], -0.1, 0, WHITE)
  })
  const crown = [
    [-0.01, 1.2],
    [0, 1.62],
    [0.18, 1.62],
    [0.19, 0.3],
  ] as const
  model.turned([0, 0, roof], crown, 16, WHITE)
  const dome = [
    [0, 1.25],
    [0.4, 1.2],
    [0.8, 0.85],
    [1.1, 0.05],
  ] as const
  addRibbed(model, [0, 0, roof + 0.15], dome, { ribs: 16, deep: 0.08, stuff: WHITE })
  addFinial(model, [0, 0, tip - 0.05], 1, GOLD)
}
