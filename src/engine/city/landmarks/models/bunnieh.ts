import type { Ring } from '@/engine/city/build/lathe.ts'
import { facadesOf, type Facade } from '../kit/facade.ts'
import { block, mirrored } from '../kit/hall.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDrum,
  addFinial,
  archedOpening,
  DARK_GLASS,
  DARK_ROOM,
} from '../kit/parts.ts'
import type { Local, Shaper } from '../kit/shaper.ts'
import { smooth, stone, tiles, type Stuff } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const STONE = stone('#e6dcc6', 0.35)
const WHITE = smooth('#efe9da')
const SHADE = smooth('#cfc4ab')
const ROOF = smooth('#cabfa6')
const SCRIPT = tiles('net', '#d8ccb0', 0.5)
const DARK_GREEN = smooth('#1f3a2c')
const YELLOW = smooth('#d9c04a')
const BLUE = tiles('flowers', '#2b419f', 1)
const PALE_BLUE = tiles('curls', '#8fa3cf', 0.8)
const TEAL = tiles('vines', '#2b6268', 1.5)
const CAP = tiles('plain', '#1d7466', 0.5)

/**
 * Measured in the photo of 2014, where the dome, 16 m wide on the map, and the minaret, 55 m in Wikipedia, agree with
 * each other, and checked in the photo of 2025. Right to about 10%.
 */
const UP = {
  ...{ floor: 0.5, spring: 7.4, arch: 11, script: 11.9, band: 13.5, wall: 15.6 },
  ...{ block: 20, belly: 27, tip: 36 },
} as const
const BAYS = 5
/** Metres from the front to the wall with the doors. */
const PORCH = 6
/** At the right end of the porch, inside it. The shaft runs up through its roof. */
const MINARET = { aside: 3.2, radius: 1.95, slim: 1.35 } as const
const SHAFT = {
  foot: 34.3,
  out: 35.3,
  rail: 39.6,
  neck: 41,
  crown: 49.6,
  cap: 50.4,
  tip: 53.7,
} as const

/** جامع ابن بنية by قحطان المدفعي: a dome like an egg, held by white ribs, and one slim minaret of blue tiles. */
export const buildBunnieh: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  // Both photos show the porch on the west side, with the minaret at its southern end.
  const model = standOn(ring, [-0.94, 0.336], main)
  const fine = model.into(near)
  const { left, right, back, front } = extentOf(model.localRing(ring))
  const walls = facadesOf(model, block(left, back, right, front))
  const [porch, south, east, north] = walls
  if (!porch || !south || !east || !north) throw new Error('جامع ابن بنية has four walls')
  addPorch(model, porch)
  addSouth(south)
  for (const wall of [east, north]) addWindows(wall)
  for (const wall of walls) addCrown(wall, wall.on(fine))
  model.plate([block(left, back, right, front)], UP.band + 0.3, ROOF)
  addBlock(model)

  const [dome] = site.rounds
  if (!dome) throw new Error('The dome of جامع ابن بنية is not on the map')
  const place = model.local(dome.x, dome.y)
  addEgg(model, place, dome.radius)
  const tower = [right - MINARET.aside, front - MINARET.aside] as const
  addMinaret(model.at(...tower), fine.at(...tower))
  const shelter = [right - 9, front + 10] as const
  addShelter(model.at(...shelter))
  return [
    { ring, foot: -0.5, top: UP.wall },
    blockOf(model, [-10, -10, 10, 10], UP.wall, UP.block),
    roundOf(model, place, dome.radius, UP.block, UP.tip),
    roundOf(model, tower, MINARET.radius, UP.wall, SHAFT.tip),
    roundOf(model, shelter, 2.9, -0.5, 5.6),
  ]
}

const archOf = (wall: Facade, bay: number, wide = 4.7): Arch => ({
  ...{ middle: ((bay + 0.5) / BAYS) * wall.length, width: wide },
  ...{ foot: UP.floor, spring: UP.spring, top: UP.arch, steps: 9 },
})
const bays = Array.from({ length: BAYS }, (_, i) => i)
const wholeWall = (wall: Facade): number[] => rectangle(0, -0.4, wall.length, UP.band + 0.4)

/** Above every arch the stone is folded: a flat kite with its tip on the arch. */
function addFolds(wall: Facade, shape: Arch): void {
  const half = wall.length / BAYS / 2
  const { middle, top } = shape
  addArchFrame(wall, shape, 0.28, 0.12, WHITE)
  for (const side of [-1, 1]) {
    const points = [
      ...[middle, top + 0.4],
      ...[middle + side * (half - 0.15), UP.spring + 1],
      ...[middle + side * (half - 0.15), UP.script - 0.1],
    ]
    wall.sheet([points], WHITE, 0.05)
  }
}

/** Five open arches, and behind them a cool room with blue tiles around the doors. */
function addPorch(model: Shaper, wall: Facade): void {
  const { length } = wall
  const shapes = bays.map((bay) => archOf(wall, bay))
  wall.wall(
    wholeWall(wall),
    shapes.map((shape) => archedOpening(shape, 0.9, WHITE, null)),
    STONE,
  )
  for (const shape of shapes) addFolds(wall, shape)
  // The inner side of this wall, and the other three walls of the room.
  const inner = wall.behind(0.9)
  inner.sheet(
    [
      rectangle(0, UP.floor, length, UP.arch + 1),
      ...shapes.map((shape) => mirrored(arch({ ...shape, foot: UP.floor + 0.01 }), length)),
    ],
    WHITE,
    0,
  )
  const [near, far] = [wall.place(0.4, 0, -0.9), wall.place(length - 0.4, 0, -PORCH)]
  const room = block(near[0], far[1], far[0], near[1])
  model.plate([room], UP.floor, SHADE)
  model.plate([room], UP.arch + 1, WHITE, true)
  const [, endRight, , endLeft] = facadesOf(model, room)
  for (const end of [endRight, endLeft])
    end?.behind(0).sheet([rectangle(0, UP.floor, end.length, UP.arch + 1)], WHITE, 0)
  const back = wall.behind(PORCH).behind(0)
  back.sheet([rectangle(0, UP.floor, length, UP.arch + 1)], BLUE, 0)
  for (const shape of shapes) {
    const door: Arch = { ...shape, width: 2.9, spring: 4.6, top: 6.4 }
    back.sheet([arch(door)], DARK_GLASS, 0.05)
    addArchFrame(back, door, 0.45, 0.12, WHITE)
    for (const aside of [-0.72, 0, 0.72])
      back.box(shape.middle + aside, UP.floor, 0.05, [0.09, 0.07, 4.6], WHITE)
  }
  for (let i = 0; i < 3; i++)
    wall.box(length / 2, -0.3, i * 0.36, [length, 0.36, UP.floor + 0.3 - i * 0.16], SHADE)
}

/** Two arches on each side of a plain middle with a small niche. */
function addSouth(wall: Facade): void {
  const open = bays.filter((bay) => bay !== 2)
  const shapes = open.map((bay) => archOf(wall, bay))
  const niche: Arch = { ...archOf(wall, 2, 1.1), foot: 4.6, spring: 6, top: 7 }
  wall.wall(
    wholeWall(wall),
    [
      ...shapes.map((shape) => archedOpening(shape, 1.5, WHITE, SHADE)),
      archedOpening(niche, 0.4, SHADE, SHADE),
    ],
    STONE,
  )
  for (const shape of shapes) {
    addFolds(wall, shape)
    wall.sheet([rectangle(shape.middle - 1.5, 1.2, shape.middle + 1.5, 6.6)], DARK_GLASS, -1.46)
    for (const aside of [-1.5, -0.5, 0.5, 1.5])
      wall.box(shape.middle + aside, 1.2, -1.46, [0.14, 0.12, 5.4], WHITE)
  }
}

/** Three narrow pointed windows at the top of every arch, and tall glass below them. */
function addWindows(wall: Facade): void {
  const shapes = bays.map((bay) => archOf(wall, bay))
  wall.wall(
    wholeWall(wall),
    shapes.map((shape) => archedOpening(shape, 0.7, WHITE, WHITE)),
    STONE,
  )
  for (const shape of shapes) {
    addFolds(wall, shape)
    for (const aside of [-1.35, 0, 1.35]) {
      const middle = shape.middle + aside
      const small: Arch = {
        middle,
        width: 1,
        foot: 6.7,
        spring: aside ? 7.9 : 8.8,
        top: aside ? 8.9 : 9.8,
      }
      wall.sheet([arch(small)], DARK_ROOM, -0.66)
      wall.sheet([rectangle(middle - 0.5, 1.1, middle + 0.5, 5.9)], DARK_GLASS, -0.66)
    }
  }
}

/** A band of writing, which we only hint at, and above it a zigzag of white stone around dark green triangles. */
function addCrown(wall: Facade, fine: Facade): void {
  const { length } = wall
  wall.raised([rectangle(0, UP.script, length, UP.band)], 0, 0.1, SCRIPT)
  wall.raised([rectangle(-0.3, UP.band, length + 0.3, UP.wall)], -0.35, 0.3, WHITE)
  wall.behind(0.35).sheet([rectangle(-0.3, UP.band, length + 0.3, UP.wall)], WHITE, 0)
  const pitch = length / BAYS / 2
  const [foot, top] = [UP.band + 0.28, UP.wall - 0.28]
  for (let i = 0; i < BAYS * 2; i++) {
    const [from, to] = [i * pitch + 0.32, (i + 1) * pitch - 0.32]
    const middle = (from + to) / 2
    const low = i % 2 === 0
    wall.sheet(
      [low ? [from, foot, to, foot, middle, top] : [from, top, middle, foot, to, top]],
      DARK_GREEN,
      0.32,
    )
    // Yellow rays like a fan.
    for (const share of [-0.55, 0, 0.55]) {
      const [start, end] = low ? [foot + 0.1, top - 0.45] : [top - 0.1, foot + 0.45]
      const spread = (to - from) * 0.42 * share
      const ray = [
        middle + spread - 0.07,
        start,
        middle + spread + 0.07,
        start,
        middle + spread * 0.35,
        end,
      ]
      fine.sheet([ray], YELLOW, 0.34)
    }
  }
  for (let bay = 0; bay <= BAYS; bay++) {
    const along = (bay / BAYS) * length
    wall.raised(
      [
        [
          along - 0.26,
          UP.band + 0.2,
          along + 0.26,
          UP.band + 0.2,
          along + 0.26,
          top,
          along - 0.26,
          top,
        ],
      ],
      0.3,
      0.36,
      BLUE,
    )
  }
}

/** The stepped block of stone that carries the dome. */
function addBlock(model: Shaper): void {
  const foot = UP.band
  for (const [wide, deep, top] of [
    [19, 19, UP.block - 1.2],
    [21, 11.5, UP.block - 0.6],
    [11.5, 21, UP.block - 0.6],
    [15.5, 15.5, UP.block],
  ] as const)
    model.box([0, 0, foot], [wide, deep, top - foot], STONE, { lid: ROOF })
}

/** Wide in its lower half, like an egg. White ribs rise from the foot and end where it is widest. */
function addEgg(model: Shaper, [right, front]: readonly [number, number], radius: number): void {
  const [foot, widest] = [UP.block - 0.1, UP.belly - UP.block]
  const neck = radius * 0.68
  const high = UP.tip - foot
  const lower = Array.from({ length: 7 }, (_, i): Ring => {
    const share = i / 6
    return [share * widest, neck + (radius - neck) * Math.sin((share * Math.PI) / 2)]
  })
  const upper = Array.from({ length: 14 }, (_, i): Ring => {
    const share = (i + 1) / 14
    // Round like an egg, with only a hint of a point.
    const wide = Math.cos((share * Math.PI) / 2) ** 0.66
    return [widest + share * (high - widest), Math.max(0.01, radius * wide)]
  })
  model.turned([right, front, foot], [...lower, ...upper], 56, TEAL, { motifs: 32 })
  addFinial(model, [right, front, UP.tip - 0.1], 2.1)

  const ribs = 22
  const reach = lower.map(([up, wide]): Ring => [up, wide + 0.12])
  const tip: Ring = [widest + 0.9, radius + 0.55]
  const line = [...reach, tip]
  for (let i = 0; i < ribs; i++)
    addRib(model.at(right, front, (i / ribs) * Math.PI * 2), foot, line)
}

/** One flat bow of concrete that follows `line`, its inner edge. */
function addRib(model: Shaper, foot: number, line: readonly Ring[]): void {
  const half = 0.17
  line.slice(1).forEach(([topUp, top], i) => {
    const [lowUp, low] = line[i] ?? [0, 0]
    const deep = (share: number): number => 0.34 + 0.3 * Math.sin(share * Math.PI)
    const [a, b] = [deep(i / line.length), deep((i + 1) / line.length)]
    const corner = (wide: number, aside: number, up: number): Local => [aside, wide, foot + up]
    const [p, q] = [low + a, top + b]
    model.face(
      [
        corner(p, -half, lowUp),
        corner(p, half, lowUp),
        corner(q, half, topUp),
        corner(q, -half, topUp),
      ],
      WHITE,
    )
    model.face(
      [
        corner(p, half, lowUp),
        corner(low, half, lowUp),
        corner(top, half, topUp),
        corner(q, half, topUp),
      ],
      WHITE,
    )
    model.face(
      [
        corner(low, -half, lowUp),
        corner(p, -half, lowUp),
        corner(q, -half, topUp),
        corner(top, -half, topUp),
      ],
      WHITE,
    )
    if (i === line.length - 2)
      model.face(
        [
          corner(q, -half, topUp),
          corner(q, half, topUp),
          corner(top, half, topUp),
          corner(top, -half, topUp),
        ],
        WHITE,
      )
  })
}

/** Eight sides in two kinds of blue, white edges, and a balcony of folded stone. */
function addMinaret(model: Shaper, near: Shaper): void {
  const { radius, slim } = MINARET
  addTiled(model, radius, 0, SHAFT.foot)
  const facets = { facets: true, from: Math.PI / 8 } as const
  const wide = radius / Math.cos(Math.PI / 8)
  const piece = (outline: readonly Ring[], stuff: Stuff): void =>
    model.turned([0, 0, 0], outline, 8, stuff, facets)
  piece(
    [
      [SHAFT.foot, wide],
      [SHAFT.out, wide * 1.32],
      [(SHAFT.out + SHAFT.rail) / 2, wide * 1.42],
      [SHAFT.rail, wide * 1.18],
      [SHAFT.neck - 0.3, slim * 1.12],
      [SHAFT.neck, slim * 1.1],
    ],
    WHITE,
  )
  // Openings like large diamonds, with the dark inside behind them.
  addDrum(near, [0, 0], radius * 1.37, 8, (side) => {
    const middle = side.length / 2
    const up = (SHAFT.out + SHAFT.rail) / 2
    const diamond = (size: number): number[] => [
      ...[middle, up - 1.5 * size, middle + 0.72 * size, up],
      ...[middle, up + 1.5 * size, middle - 0.72 * size, up],
    ]
    side.raised([diamond(1.28), diamond(1)], -0.25, 0.16, WHITE)
    side.sheet([diamond(1)], DARK_ROOM, 0.1)
  })
  addTiled(model, slim, SHAFT.neck, SHAFT.crown)
  // White points stand around the foot of the cap.
  addDrum(model, [0, 0], slim, 8, (side) => {
    const { length } = side
    side.raised(
      [[0, SHAFT.crown, length, SHAFT.crown, length / 2, SHAFT.cap + 0.3]],
      -0.12,
      0.08,
      WHITE,
    )
  })
  model.turned(
    [0, 0, SHAFT.crown],
    [
      [0, slim * 0.98],
      [0.8, slim * 1.06],
      [1.8, slim * 1.1],
      [2.8, slim * 0.86],
      [3.6, slim * 0.46],
      [SHAFT.tip - SHAFT.crown, 0.03],
    ],
    24,
    CAP,
  )
  addFinial(model, [0, 0, SHAFT.tip - 0.1], 1.7)
}

function addTiled(model: Shaper, radius: number, foot: number, top: number): void {
  addDrum(model, [0, 0], radius, 8, (side, i) => {
    const { length } = side
    side.sheet([rectangle(0, foot, length, top)], i % 2 ? BLUE : PALE_BLUE, 0)
    for (const along of [0.09, length - 0.09])
      side.box(along, foot, 0, [0.18, 0.05, top - foot], WHITE)
    // White points divide every side into tall fields, as the tiles do.
    const field = length * 3.1
    const count = Math.round((top - foot) / field)
    for (let k = 1; k < count; k++) {
      const up = foot + (k / count) * (top - foot)
      for (const way of [-1, 1]) {
        const edge = way < 0 ? 0 : length
        const points = [
          edge,
          up - length * 0.42,
          edge - way * length * 0.4,
          up,
          edge,
          up + length * 0.42,
        ]
        side.sheet([points], WHITE, 0.03)
      }
    }
  })
}

/** A small white shelter in front of the porch, folded like paper, with blue tiles inside its four arches. */
function addShelter(model: Shaper): void {
  const outline: readonly Ring[] = [
    [0, 2.9],
    [2.6, 3.3],
    [4.2, 2.7],
    [5.3, 1.3],
    [5.7, 0.05],
  ]
  model.turned([0, 0, 0], outline, 8, WHITE, { facets: true, from: Math.PI / 8 })
  for (let i = 0; i < 4; i++) {
    const [front] = facadesOf(model.at(0, 0, (i * Math.PI) / 2), block(-1.2, -3.25, 1.2, 3.25))
    if (!front) continue
    const shape: Arch = { middle: front.length / 2, width: 1.8, foot: 0.1, spring: 2, top: 3.5 }
    front.raised([arch({ ...shape, width: 2.3, top: 3.9 }), arch(shape)], -0.9, 0, WHITE)
    front.sheet([arch(shape)], BLUE, -0.12)
  }
}
