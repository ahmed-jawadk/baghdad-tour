import { ISHTAR_LETTERS } from '@/content/shop-signs.ts'
import { Facade, facadesOf } from '../kit/facade.ts'
import { addHall, block, longest, wallsFacing } from '../kit/hall.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import { addParapet, DARK_GLASS } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { layered, smooth } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const WHITE = smooth('#ddd9cf')
const CONCRETE = smooth('#c9bfac')
const BROWN = layered('#857868')
const SHUTTER = smooth('#5f3d30')
const SLAT = smooth('#754d3c')
const ROOF = smooth('#b5ab9a')
const SHED = smooth('#7b6c58')
const IRON = smooth('#8b8f92')

/**
 * 99 m in two sources. All other heights follow from the photo of 2013, and what stands where from the map, which
 * draws the round column, the cut corner and the slab exactly.
 */
const UP = { low: 8, lobby: 8.5, base: 29, wing: 64.5, tower: 81, slab: 99 } as const
/** The high part: a block at the left front corner. Metres to the right and to the front. */
const HIGH = { left: -25.3, right: 6, back: -3, front: 24.2 } as const
const COLUMNS = [
  { x: -8.9, y: 22.9, radius: 3.5, top: 86 },
  { x: 23.4, y: 19.2, radius: 4.3, top: 67 },
] as const
const SLAB = [-27.7, -9, -24.2, 12.6] as const
/** The half round room under the roof, on the side of the river. */
const DRUM = { x: -14.5, y: -25, radius: 9, foot: 55.5, top: 63.8 } as const

/** فندق عشتار: two towers of white floors between round columns, and brown shutters all around. */
export const buildIshtar: ModelBuilder = (site, { main, signs }) => {
  const [ring, around] = [outlineOf(site), outlineOf(site, 1)]
  const model = standOn(ring, [0.88, 0.47], main)
  const own = model.localRing(ring)
  addLowHouse(model, model.localRing(around))

  // The base with its shutters, and above it the lower wing with white floors.
  for (const wall of facadesOf(model, own)) {
    wall.wall(rectangle(0, UP.low - 0.5, wall.length, UP.base), [], WHITE)
    if (wall.length > 5) addShutters(wall, UP.lobby, UP.base - 1, 6, 0.5)
    wall.wall(rectangle(0, UP.base, wall.length, UP.wing), [], WHITE)
    addParapet(wall, UP.wing - 0.1, 0.9, WHITE, 0.1)
  }
  model.plate([own], UP.wing, ROOF)
  const [back, right] = [
    longest(wallsFacing(facadesOf(model, own), [0, -1])),
    longest(wallsFacing(facadesOf(model, own), [1, 0])),
  ]
  for (const wall of [back, right]) addRooms(wall)
  const front = new Facade(model, [HIGH.right, 23.55], [20, 22.95])
  addWhiteFloors(front)

  addTower(model)
  for (const { x, y, radius, top } of COLUMNS) {
    model.turned(
      [x, y, UP.low - 1],
      [
        [0, radius],
        [top - UP.low + 1, radius],
        [top - UP.low + 1.02, 0.02],
      ],
      24,
      BROWN,
    )
  }
  const [l, b, r, f] = SLAB
  model.box([(l + r) / 2, (b + f) / 2, 0], [r - l, f - b, UP.slab], WHITE)
  addDrum(model)
  addMasts(model)
  const name = new Facade(
    model,
    [HIGH.right - 11.8, HIGH.front + 0.62],
    [HIGH.right, HIGH.front + 0.62],
  )
  name.sign(signs, {
    ...{ along: 7.3, up: 76, out: 0.02, wide: 8.6 },
    ...{ picture: ISHTAR_LETTERS, board: '#dad6cb', writing: '#26282b' },
  })
  return [
    { ring: around, foot: -0.5, top: UP.low },
    { ring, foot: UP.low, top: UP.wing },
    blockOf(model, [HIGH.left, HIGH.back, HIGH.right, HIGH.front], UP.wing, UP.tower),
    blockOf(model, SLAB, 0, UP.slab),
    ...COLUMNS.map(({ x, y, radius, top }) => roundOf(model, [x, y], radius, 0, top)),
  ]
}

/** The entrance halls around the foot of the towers: low, white, with a few wide arches. */
function addLowHouse(model: Shaper, ring: readonly number[]): void {
  const shapeOf = (length: number, count: number, i: number): Arch => ({
    ...{ middle: ((i + 0.5) / count) * length, width: 3.4, foot: 0.4 },
    ...{ spring: 2.6, top: 4.3, style: 'round', steps: 8 },
  })
  const walls = addHall(model, ring, {
    ...{ high: UP.low, wall: WHITE, edge: CONCRETE, roof: ROOF },
  })
  for (const wall of walls) {
    if (wall.length < 9) continue
    const count = Math.floor(wall.length / 7)
    wall.raised([rectangle(0, 5.7, wall.length, 6.3)], 0, 0.25, CONCRETE)
    for (let i = 0; i < count; i++) {
      const outline = arch(shapeOf(wall.length, count, i))
      wall.raised([outline], 0, 0.06, DARK_GLASS)
      wall.box(((i + 0.5) / count) * wall.length, 0.4, 0.06, [0.12, 0.08, 3.4], CONCRETE)
    }
  }
}

/** Brown wooden shutters in a white frame. The wall is brown, and only the frame stands out. */
function addShutters(wall: Facade, foot: number, top: number, floors: number, frame: number): void {
  const { length } = wall
  const bays = Math.max(1, Math.round(length / 4.3))
  const high = (top - foot) / floors
  wall.sheet([rectangle(0.3, foot, length - 0.3, top)], SHUTTER, 0.04)
  for (let i = 0; i <= bays; i++)
    wall.box((i / bays) * length, foot, 0, [frame, 0.5, top - foot], WHITE)
  for (let i = 0; i <= floors; i++)
    wall.box(length / 2, foot + i * high - 0.22, 0, [length, 0.42, 0.44], WHITE)
  const leaves = bays * 4
  for (let i = 0; i < leaves; i++)
    if (i % 2)
      wall.box(((i + 0.5) / leaves) * length, foot, 0.04, [length / leaves, 0.06, top - foot], SLAT)
}

/** The side of the river: rooms behind shutters, and a last floor with half round windows. */
function addRooms(wall: Facade): void {
  addShutters(wall, UP.base + 1, 56.4, 8, 0.7)
  addHalfMoons(wall, 58.4, 2)
  wall.raised([rectangle(0, 56.6, wall.length, 57.6)], 0, 0.6, WHITE)
}

/** A row of windows like half a moon. */
function addHalfMoons(wall: Facade, foot: number, radius: number): void {
  const count = Math.floor(wall.length / (radius * 2.6))
  for (let i = 0; i < count; i++) {
    const shape: Arch = {
      ...{ middle: ((i + 0.5) / count) * wall.length, width: radius * 2, foot },
      ...{ spring: foot + 0.15, top: foot + radius, style: 'round', steps: 8 },
    }
    wall.raised([arch(shape)], 0, 0.05, DARK_GLASS)
  }
}

/** White balconies from wall to wall, one above the other, with dark glass between them. */
function addWhiteFloors(wall: Facade): void {
  const { length } = wall
  const floors = 10
  const [foot, top] = [UP.base + 0.8, 58]
  const high = (top - foot) / floors
  wall.sheet([rectangle(0, foot, length, top)], DARK_GLASS, 0.03)
  for (let i = 0; i < floors; i++) {
    wall.box(length / 2, foot + i * high, 0.02, [length, 1, high * 0.5], WHITE)
    // The tops of the windows are round.
    const bays = 5
    for (let k = 0; k <= bays; k++)
      wall.box((k / bays) * length, foot + (i + 0.5) * high, 0.02, [0.5, 0.35, high * 0.5], WHITE)
  }
  addHalfMoons(wall, 60, 1.3)
}

/** The high part on the side of the square. */
function addTower(model: Shaper): void {
  const { left, right, back, front } = HIGH
  // The corner towards the slab is cut off, as on the map.
  const ring = [left, 19.9, -18.2, front + 0.5, right, front + 0.5, right, back, left, back]
  model.prism([ring], UP.base, UP.tower, WHITE)
  model.plate([ring], UP.tower, ROOF)
  const walls = facadesOf(model, ring)
  const [cut, face, side] = walls
  const top = 74
  if (cut) addShutters(cut, UP.base + 2, top, 13, 0.9)
  if (face) {
    // From left to right: shutters, the round column, dark glass with small round balconies.
    const shutters = new Facade(model, [-18.2, front + 0.5], [-12.6, front + 0.5])
    addShutters(shutters, UP.base + 2, top, 13, 0.9)
    const glass = new Facade(model, [-5.3, front + 0.5], [right, front + 0.5])
    glass.sheet([rectangle(0, UP.base + 0.5, glass.length, top)], DARK_GLASS, 0.04)
    for (const along of [0.2, 2.6, 4, 7.4, 8.8, 11])
      glass.box(along, UP.base + 0.5, 0.04, [0.32, 0.35, top - UP.base - 0.5], WHITE)
    for (let floor = 0; floor < 13; floor++)
      model.turned(
        [right - 5.6, front + 0.5, UP.base + 3 + floor * 3.3],
        [
          [0, 1.5],
          [1.5, 1.7],
          [1.52, 0.02],
        ],
        12,
        WHITE,
      )
  }
  if (side) addShutters(side, UP.wing + 1.2, top, 2, 0.7)
  // A white box stands out around the last two floors.
  for (const wall of walls.slice(0, 3))
    wall.raised([rectangle(-0.3, top, wall.length + 0.3, UP.tower + 0.8)], 0, 1.1, WHITE)
}

function addDrum(model: Shaper): void {
  const { x, y, radius, foot, top } = DRUM
  const half = { from: 0, sweep: Math.PI } as const
  const ring = (from: number, to: number, out: number, stuff: typeof WHITE): void =>
    model.turned(
      [x, y, from],
      [
        [0, 0.4],
        [0.01, out],
        [to - from, out],
        [to - from + 0.01, 0.4],
      ],
      28,
      stuff,
      half,
    )
  ring(foot, foot + 2, radius, CONCRETE)
  ring(foot + 2, foot + 4.7, radius - 0.7, DARK_GLASS)
  ring(foot + 4.7, top, radius + 0.3, CONCRETE)
  for (let i = 0; i <= 12; i++) {
    const angle = (i / 12) * Math.PI
    const [px, py] = [x + Math.cos(angle) * (radius - 0.6), y - Math.sin(angle) * (radius - 0.6)]
    model.rod([px, py, foot + 2], [px, py, foot + 4.7], 0.06, CONCRETE, 4)
  }
}

/** Sheds and thin aerials on the roofs. */
function addMasts(model: Shaper): void {
  const shed = block(-4, -19, 18, -6)
  addHall(model, shed, { foot: UP.wing, high: UP.wing + 5, wall: SHED, edge: SHED, roof: ROOF })
  for (const [x, y, foot, high] of [
    [-16, 8, UP.tower, 24],
    [-19, 2, UP.tower, 15],
    [-10, 2, UP.tower, 9],
    [8, -12, UP.wing + 5, 10],
  ] as const)
    model.rod([x, y, foot], [x, y, foot + high], 0.28, IRON, 4, 0.06)
}
