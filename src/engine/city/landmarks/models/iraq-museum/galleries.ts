import { MUSEUM_LETTERS } from '@/content/shop-signs.ts'
import type { BoxWriter } from '@/engine/city/build/box-writer.ts'
import { Facade, facadesOf, type Opening } from '../../kit/facade.ts'
import { block, facingInwards } from '../../kit/hall.ts'
import { arch, rectangle, type Arch } from '../../kit/outlines.ts'
import { addParapet, DARK_ROOM } from '../../kit/parts.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { brick, polished, smooth, stone } from '../../kit/stuff.ts'

const BUFF = brick('#bd9a66', 0.35)
const PALE = smooth('#dcd5c6')
const ROOF = smooth('#c8bda8')
const SLAB = smooth('#d9d0bc')
const FRAME = smooth('#6f8f7c')
const TOWER = stone('#ddd5c4', 0.35)
const HONEY_COLOUR = '#cdb98a'
const HONEY = stone(HONEY_COLOUR, 0.45)
const GREEN = smooth('#3f5e52')
const WOOD = smooth('#7d4423')
const WINDOW = polished('#40617a')

/** Metres from the gate, to the right and to the front. The tower is at the corner of the front, as in Wikipedia. */
export const GALLERIES = {
  high: 10.4,
  tower: { left: 42.3, right: 53.7, back: -31.8, front: -20.35, high: 17 },
} as const
/** The newer entrance: this part of the outline, and the height of its roof. */
const ENTRANCE = {
  left: 65.6,
  back: -60.5,
  front: -28.5,
  high: 10.9,
  floor: 4.9,
  step: 0.75,
} as const

/** Long closed walls with a row of small windows just below the flat roof. */
export function addGalleries(
  model: Shaper,
  near: Shaper,
  ring: readonly number[],
  courts: readonly (readonly number[])[],
  signs: BoxWriter,
): void {
  model.plate([ring, ...courts], GALLERIES.high, ROOF)
  const inner = courts.flatMap((court) => facadesOf(model, facingInwards(court)))
  for (const wall of [...facadesOf(model, ring), ...inner]) {
    const [right, front] = wall.place(wall.length / 2, 0, 0)
    const { left, back, front: edge } = ENTRANCE
    const isEntrance = right > left && front > back && front < edge
    if (!isEntrance) addGallery(wall, wall.on(near))
    else if (wall.length > 17) addEntrance(model, wall, signs)
    else addStoneWall(wall)
  }
  addTower(model)
}

function addGallery(wall: Facade, fine: Facade): void {
  const { length } = wall
  const { high } = GALLERIES
  const row = length > 5
  const strip = rectangle(0.6, high - 1.95, length - 0.6, high - 0.55)
  wall.wall(
    rectangle(0, -0.4, length, high),
    row ? [{ shape: strip, deep: 0.3, side: FRAME, back: DARK_ROOM }] : [],
    BUFF,
  )
  wall.box(length / 2, high - 0.12, -0.3, [length + 1.1, 1.05, 0.34], SLAB)
  wall.raised([rectangle(0, -0.4, length, 2.5)], 0, 0.06, PALE)
  if (!row) return
  const count = Math.max(1, Math.round((length - 1.2) / 2.1))
  for (let i = 0; i <= count; i++) {
    const along = 0.6 + (i / count) * (length - 1.2)
    wall.box(along, high - 1.95, -0.25, [0.42, 0.27, 1.4], FRAME)
    fine.box(along, -0.4, 0.05, [0.3, 0.14, 2.9], PALE)
  }
}

/** Pale stone, with a row of narrow upright slots near the top. */
function addTower(model: Shaper): void {
  const { left, right, back, front, high } = GALLERIES.tower
  const ring = block(left, back, right, front)
  model.plate([ring], high - 0.3, ROOF)
  for (const wall of facadesOf(model, ring)) {
    const slots = 14
    const openings = Array.from({ length: slots }, (_, i): Opening => {
      const along = ((i + 1) / (slots + 1)) * wall.length
      return {
        shape: rectangle(along - 0.13, high - 3, along + 0.13, high - 1.5),
        ...{ deep: 0.3, side: PALE, back: DARK_ROOM },
      }
    })
    wall.wall(rectangle(0, GALLERIES.high - 0.3, wall.length, high), openings, TOWER)
    addParapet(wall, high - 0.15, 0.25, SLAB, 0.1)
  }
}

/** The side walls of the newer entrance, with two rows of narrow windows. */
function addStoneWall(wall: Facade): void {
  const { length } = wall
  const count = length > 6 ? 4 : 0
  const openings = Array.from({ length: count }, (_, i) => length / 2 + (i - 1.5) * 1.25).flatMap(
    (along) =>
      [1.6, 6.6].map((foot): Opening => ({
        shape: rectangle(along - 0.3, foot, along + 0.3, foot + 1.5),
        ...{ deep: 0.2, side: WOOD, back: WINDOW },
      })),
  )
  wall.wall(rectangle(0, -0.4, length, ENTRANCE.high), openings, HONEY)
  wall.raised([rectangle(0, -0.4, length, 0.8)], 0, 0.05, GREEN)
  addParapet(wall, ENTRANCE.high - 0.1, 0.12, HONEY, 0)
}

/** The upper floor stands out over the door, on four square columns of green stone. */
function addEntrance(model: Shaper, wall: Facade, signs: BoxWriter): void {
  const { length } = wall
  const { floor, high, step } = ENTRANCE
  const middle = length / 2
  const windows = [
    [middle - 6.3, 1.7],
    [middle, 2.9],
    [middle + 6.3, 1.7],
  ] as const
  wall.wall(
    rectangle(0, -0.4, length, high),
    [
      { shape: rectangle(0.25, step, length - 0.25, floor), deep: 4.2, side: HONEY, back: HONEY },
      ...windows.map(([along, half]): Opening => ({
        shape: rectangle(along - half, 6, along + half, 7.75),
        ...{ deep: 0.3, side: WOOD, back: WINDOW },
      })),
    ],
    HONEY,
  )
  for (const [along, half] of windows) {
    wall.box(along, 7.15, -0.28, [half * 2, 0.08, 0.1], WOOD)
    for (let i = -1; i <= 1; i++)
      wall.box(along + (i * half) / 2, 6, -0.28, [0.1, 0.08, 1.75], WOOD)
  }
  for (const along of [0.75, length * 0.335, length * 0.665, length - 0.75])
    wall.box(along, step, -1.1, [1, 1, floor - step], GREEN, true)
  const door: Arch = { middle, width: 3.8, foot: step, spring: 3.7, top: 4.25, style: 'segment' }
  wall.sheet([arch(door)], WOOD, -4.1)
  wall.sheet([rectangle(middle - 0.85, step, middle + 0.85, 3.1)], DARK_ROOM, -4.05)
  for (const along of [middle - 5.4, middle + 4.3])
    wall.sheet([rectangle(along - 0.5, step, along + 0.5, 3)], WOOD, -4.1)
  for (let i = 0; i < 4; i++)
    wall.box(middle, -0.3, i * 0.4, [length + 0.6, 0.4, step + 0.3 - i * 0.18], GREEN)
  wall.raised([rectangle(middle - 3.2, 8.35, middle + 3.2, 10.5)], 0, 0.07, HONEY)
  wall.sign(signs, {
    ...{ along: middle, up: 8.9, out: 0.08, wide: 6, picture: MUSEUM_LETTERS },
    ...{ board: HONEY_COLOUR, writing: '#33291f' },
  })
  // This part is a little higher than the roof of the galleries.
  const [a, b] = [wall.place(0, 0, 0), wall.place(length, 0, 0)]
  const [c, d] = [wall.place(length, 0, -9), wall.place(0, 0, -9)]
  const roof = [a, b, c, d].flatMap(([right, front]) => [right, front])
  model.plate([roof], high - 0.05, ROOF)
  for (const side of facadesOf(model, roof).slice(1))
    side.wall(rectangle(0, GALLERIES.high - 0.2, side.length, high), [], HONEY)
}
