import type { Facade } from '../../kit/facade.ts'
import { addRope } from '../../kit/hall.ts'
import { EDGE, IRON } from '../../kit/old-brick.ts'
import { arch, rectangle, type Arch } from '../../kit/outlines.ts'
import { addArchFrame, archedOpening, DARK_GLASS, DARK_ROOM } from '../../kit/parts.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { polished, smooth, woven } from '../../kit/stuff.ts'
import {
  BLUE_IRON,
  BRICK_STARS,
  CORNICE,
  MARBLE,
  PALE_STONE,
  STONE_EDGE,
  STONE_STARS,
  UP,
  VERSES,
  YELLOW_BRICK,
} from './sizes.ts'

const HERRINGBONE = woven('#d8bd86', 0.34)
const GRILLE = smooth('#dcd6c6')
const TIMBER = smooth('#5c443a')
const TIMBER_DARK = smooth('#45322b')
const BRASS = polished('#a8802f')
const ROOM = smooth('#5d5344')
const SHUTTERS = smooth('#8a6b45')

/** The walls that look at the courtyard: marble below, blue windows in pointed arches, and two bands of verses. */
export function addCourtWall(wall: Facade, fine: Facade): void {
  const { length } = wall
  const top = UP.court
  const bays = Math.max(1, Math.round(length / 4.9))
  const pitch = length / bays
  const windows = Array.from({ length: bays }, (_, i): Arch => ({
    ...{ middle: (i + 0.5) * pitch, width: i % 2 ? 2.7 : 2.1, foot: i % 2 ? 0.1 : 1.7 },
    ...{ spring: 4, top: i % 2 ? 5.7 : 5.3 },
  }))
  wall.wall(
    rectangle(0, -0.4, length, top),
    windows.map((shape) => archedOpening(shape, 0.4, EDGE, DARK_GLASS)),
    YELLOW_BRICK,
  )
  let from = 0
  for (const { middle, width, foot } of windows) {
    if (foot < 1) {
      wall.raised([rectangle(from, -0.4, middle - width / 2 - 0.1, 1.6)], 0, 0.1, MARBLE)
      from = middle + width / 2 + 0.1
    }
  }
  if (from < length - 0.1) wall.raised([rectangle(from, -0.4, length, 1.6)], 0, 0.1, MARBLE)
  windows.forEach((shape, i) => {
    addArchFrame(wall, shape, i % 2 ? 0.42 : 0.16, 0.08, EDGE)
    const { middle, width, foot, spring } = shape
    for (const share of [-0.3, 0, 0.3])
      fine.box(middle + width * share, foot, -0.36, [0.07, 0.05, spring + 0.6 - foot], BLUE_IRON)
    for (let up = foot + 0.7; up < spring + 0.4; up += 0.75)
      fine.box(middle, up, -0.36, [width, 0.05, 0.07], BLUE_IRON)
    wall.box(middle, foot, -0.38, [width, 0.05, i % 2 ? 1.1 : 0.15], BLUE_IRON)
    fine.box(i * pitch, 1.6, 0, [0.3, 0.06, 5], EDGE)
  })
  wall.raised([rectangle(0, 7.75, length, 8.4)], 0, 0.07, VERSES)
  wall.raised([rectangle(0, 7, length, 7.4)], 0, 0.06, VERSES)
  wall.raised([rectangle(0, top - 0.4, length, top + 0.12)], -0.35, 0.45, CORNICE)
  for (let x = 0.3; x < length; x += 0.6) fine.box(x, top - 0.58, 0, [0.16, 0.32, 0.18], CORNICE)
}

interface StreetOptions {
  /** The first and the last field that the wooden balcony covers. */
  readonly balcony?: readonly [number, number]
}

/** The walls along the streets: brick laid in a zigzag inside pointed arches, between carved stripes. */
export function addStreetWall(wall: Facade, fine: Shaper, { balcony }: StreetOptions = {}): void {
  const { length } = wall
  const top = UP.street
  const near = wall.on(fine)
  wall.wall(rectangle(0, -0.4, length, top), [], YELLOW_BRICK)
  wall.raised([rectangle(0, -0.4, length, 1)], 0, 0.14, MARBLE)
  wall.raised([rectangle(0, 8.35, length, 9.05)], 0, 0.06, BRICK_STARS)
  wall.raised([rectangle(-0.1, top - 0.45, length + 0.1, top + 0.15)], -0.35, 0.4, EDGE)
  const bays = Math.max(1, Math.round(length / 4.7))
  const pitch = length / bays
  for (let i = 0; i < bays; i++) {
    const middle = (i + 0.5) * pitch
    for (const side of [-1, 1]) {
      const x = middle + side * (pitch / 2 - 0.32)
      wall.raised([rectangle(x - 0.26, 1, x + 0.26, 8.35)], 0, 0.06, BRICK_STARS)
    }
    const shape: Arch = { middle, width: pitch - 1.4, foot: 1, spring: 5.5, top: 7.7 }
    wall.raised([arch(shape)], 0, 0.05, HERRINGBONE)
    addArchFrame(wall, shape, 0.14, 0.12, EDGE)
    if (balcony && i >= balcony[0] && i <= balcony[1]) continue
    const window: Arch = { middle, width: 0.95, foot: 4, spring: 5.4, top: 6 }
    wall.sheet([arch(window)], DARK_ROOM, 0.07)
    addArchFrame(wall, window, 0.13, 0.14, EDGE)
    for (const x of [-0.24, 0, 0.24]) near.box(middle + x, 4, 0.07, [0.045, 0.05, 1.7], GRILLE)
    for (let up = 4.3; up < 5.7; up += 0.36) near.box(middle, up, 0.07, [0.95, 0.05, 0.045], GRILLE)
  }
  if (!balcony) return
  const [from, to] = [balcony[0] * pitch, (balcony[1] + 1) * pitch]
  addShanasheel(wall, near, fine, (from + to) / 2, to - from - 0.7)
}

/** The wooden balcony of a Baghdadi house: panels below, sliding windows, and a roof with a carved edge. */
function addShanasheel(
  wall: Facade,
  near: Facade,
  fine: Shaper,
  middle: number,
  wide: number,
): void {
  const [foot, sill, head, top] = [3.9, 5, 7, 8.6]
  const out = 1.35
  wall.box(middle, foot, 0, [wide, out, top - foot], TIMBER)
  wall.box(middle, top, 0, [wide + 1, out + 0.55, 0.28], TIMBER_DARK)
  for (const up of [foot - 0.12, sill - 0.1, head + 0.05])
    wall.box(middle, up, 0, [wide + 0.16, out + 0.08, 0.14], TIMBER_DARK)
  const count = Math.round(wide / 0.95)
  for (let i = 0; i < count; i++) {
    const x = middle - wide / 2 + ((i + 0.5) * wide) / count
    wall.box(x, sill + 0.15, out, [wide / count - 0.22, 0.03, head - sill - 0.25], TIMBER_DARK)
    near.box(x, sill + 0.35, out + 0.03, [wide / count - 0.46, 0.03, 0.65], DARK_GLASS)
    near.box(x, sill + 1.15, out + 0.03, [wide / count - 0.46, 0.03, 0.55], DARK_GLASS)
    near.box(x, foot + 0.2, out, [wide / count - 0.3, 0.04, 0.65], TIMBER_DARK)
    near.box(x, head + 0.35, out, [wide / count - 0.3, 0.04, 1], TIMBER_DARK)
    fine.rod(wall.place(x, foot - 1, 0.05), wall.place(x, foot - 0.1, out - 0.15), 0.06, TIMBER, 4)
  }
  for (let x = -wide / 2 - 0.4; x <= wide / 2 + 0.4; x += 0.3)
    near.box(middle + x, top - 0.25, out + 0.48, [0.14, 0.05, 0.27], TIMBER_DARK)
}

/** The gate on the street: a rope of brick around a deep arch, and a closed door of brass. */
export function addGate(wall: Facade, fine: Shaper): void {
  const { length } = wall
  const top = UP.gate
  const middle = length / 2
  const shape: Arch = { middle, width: 3.9, foot: -0.3, spring: 4.6, top: 7.4 }
  const face = rectangle(0, -0.4, length, top)
  wall.wall(face, [archedOpening(shape, 1.3, HERRINGBONE, BRICK_STARS)], BRICK_STARS)
  wall.raised([rectangle(-0.15, top - 0.5, length + 0.15, top + 0.2)], -2.6, 0.4, EDGE)
  wall.raised([rectangle(0.5, 8.3, length - 0.5, 9.3)], 0, 0.1, VERSES)
  addArchFrame(wall, shape, 0.55, 0.14, EDGE)
  for (const x of [0.28, length - 0.28])
    wall.raised([rectangle(x - 0.28, -0.4, x + 0.28, top - 0.5)], 0, 0.16, EDGE)
  for (const side of [-1, 1]) {
    const x = middle + side * (length / 2 - 0.95)
    wall.raised([rectangle(x - 0.3, -0.4, x + 0.3, 1.7)], 0, 0.2, MARBLE)
  }
  wall.raised([rectangle(middle - 1.9, 3.95, middle + 1.9, 4.55)], -1.3, -1.2, VERSES)
  wall.box(middle, -0.2, -1.28, [3.3, 0.06, 4], BRASS)
  const near = wall.on(fine)
  for (const side of [-1, 1])
    for (let row = 0; row < 5; row++)
      near.box(middle + side * 0.75, 0.15 + row * 0.74, -1.22, [1.1, 0.05, 0.6], BRASS)
  near.box(middle, -0.2, -1.22, [0.06, 0.07, 4], IRON)
  const line = arch({ ...shape, width: 3.95, foot: 1.2, top: 7.45 })
  addRope(near, fine, [...line.slice(2), ...line.slice(0, 2)], 0.15, 0.22, EDGE)
}

interface StoneOptions {
  readonly top: number
  /** One row of high arches beside the street, or two rows of lower ones around the courtyard. */
  readonly rows: 1 | 2
}

/** Pale stone with pointed arches, and a carved stripe below the edge of the roof. */
export function addStoneWall(wall: Facade, fine: Shaper, { top, rows }: StoneOptions): void {
  const { length } = wall
  const bays = Math.max(1, Math.round(length / (rows === 1 ? 6.4 : 4.4)))
  const pitch = length / bays
  const shapes = Array.from({ length: bays }, (_, i): Arch[] => {
    const middle = (i + 0.5) * pitch
    if (rows === 1) return [{ middle, width: pitch - 2.3, foot: 0.9, spring: 5.6, top: 7.9 }]
    return [
      { middle, width: pitch - 1.5, foot: -0.2, spring: 2.5, top: 3.9 },
      { middle, width: pitch - 1.3, foot: 4.9, spring: 6.9, top: 8.4 },
    ]
  }).flat()
  wall.wall(
    rectangle(0, -0.4, length, top),
    shapes.map((shape) => archedOpening(shape, 0.8, STONE_EDGE, shape.foot > 2 ? SHUTTERS : ROOM)),
    PALE_STONE,
  )
  const near = wall.on(fine)
  for (const shape of shapes) {
    addArchFrame(near, shape, 0.22, 0.1, STONE_EDGE)
    if (shape.foot <= 2 && rows === 2) continue
    for (const share of [-0.25, 0.25])
      near.box(
        shape.middle + shape.width * share,
        shape.foot,
        -0.78,
        [shape.width * 0.34, 0.05, 1.9],
        DARK_GLASS,
      )
  }
  for (let i = 0; i <= bays; i++) {
    const x = Math.min(length - 0.3, Math.max(0.3, i * pitch))
    wall.raised([rectangle(x - 0.28, -0.4, x + 0.28, top - 1.6)], 0, 0.14, STONE_STARS)
  }
  wall.raised([rectangle(0, top - 1.5, length, top - 0.45)], 0, 0.1, STONE_STARS)
  wall.raised([rectangle(0, top - 0.4, length, top + 0.15)], -0.35, 0.3, STONE_EDGE)
}

/** Plain brick with a few pointed windows, for the sides that no photo shows. */
export function addPlainWall(wall: Facade, top: number): void {
  const { length } = wall
  wall.wall(rectangle(0, -0.4, length, top), [], YELLOW_BRICK)
  wall.raised([rectangle(0, top - 0.35, length, top + 0.12)], -0.35, 0.2, EDGE)
  const count = length > 9 ? Math.round(length / 6) : 0
  for (let i = 0; i < count; i++) {
    const shape: Arch = {
      ...{ middle: ((i + 0.5) / count) * length, width: 1.3 },
      ...{ foot: 3.4, spring: 5.4, top: 6.4 },
    }
    wall.sheet([arch(shape)], DARK_ROOM, 0.03)
    addArchFrame(wall, shape, 0.16, 0.08, EDGE)
  }
}
