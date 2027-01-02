import { inset } from '@/shared/outline.ts'
import { facadesOf, Facade, type Opening } from '../kit/facade.ts'
import { addHall, block } from '../kit/hall.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addDrum,
  addParapet,
  archedOpening,
  DARK_ROOM,
} from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, smooth, tiles, type Stuff } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#b29a72', 0.3)
const EDGE = brick('#c4ad85', 0.62)
const DOME = brick('#8d7658', 0.5)
const PLASTER = smooth('#cdb88f')
const SHADE = smooth('#8a7455')
const ROOF = smooth('#bba888')
const STONE = smooth('#cfc5b0')
const WOOD = smooth('#a98a55')
/** Cut brick with a small turquoise stone in every mesh, along the whole front. */
const NET = tiles('studs', '#4f9c94', 0.42)
const AWNINGS = ['#8f3b32', '#d8d2c4', '#3f6a57', '#b58a3c'].map((hex) => smooth(hex))

/** Measured in the photo of 2016. The dome, 12.4 m wide on the map, gives the scale. */
const UP = {
  street: 6.9,
  gate: 8.8,
  yard: 6,
  church: 10.9,
  drum: 12.1,
  dome: 16.1,
  top: 21.3,
  lantern: 24.1,
} as const
/** How deep the shops along the street are. */
const SHOPS = 8
const GATE = { from: -16.4, to: -10.9 } as const

/** كنيسة اللاتين: a dome of brown brick behind a row of shops on شارع الخلفاء. */
export const buildLatinChurch: ModelBuilder = (site, { main }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [0.69, 0.72], main)
  const own = model.localRing(ring)
  const front = Math.max(...own.filter((_, i) => i % 2 === 1))
  const [dome] = site.rounds
  if (!dome) throw new Error('The dome of كنيسة اللاتين is not on the map')
  const [x, y] = model.local(dome.x, dome.y)

  addYard(model, own, front)
  const ends = own.filter((_, i) => i % 2 === 0 && Math.abs((own[i + 1] ?? 0) - front) < 0.5)
  const [left, right] = [Math.min(...ends), Math.max(...ends)]
  const shops = [
    [left, GATE.from],
    [GATE.to, right],
  ] as const
  for (const [from, to] of shops) addShops(model, from, to, front)
  addGate(model, front)

  // The body of the church below its dome: a cross with plain walls.
  const arms = [
    [x - 7.6, y - 15, x + 7.6, y + 9.4],
    [x - 11.5, y - 6.5, x + 11.5, y + 6],
  ] as const
  for (const arm of arms) {
    const walls = addHall(model, block(...arm), {
      ...{ high: UP.church, wall: PLASTER, edge: EDGE, roof: ROOF },
      openings: ({ length }) => (length > 8 ? [churchWindow(length)] : []),
    })
    for (const wall of walls)
      if (wall.length > 8) addArchFrame(wall, windowOf(wall.length), 0.22, 0.1, EDGE)
  }
  addMainDome(model, [x, y], dome.radius)
  return [
    { ring, foot: -0.5, top: 3 },
    ...shops.map(([from, to]) => blockOf(model, [from, front - SHOPS, to, front], 3, UP.street)),
    blockOf(model, [GATE.from, front - 1.4, GATE.to, front], 3, UP.gate),
    ...arms.map((arm) => blockOf(model, arm, 3, UP.church)),
    roundOf(model, [x, y], dome.radius + 0.4, UP.church, UP.top),
    roundOf(model, [x, y], 1.3, UP.top, UP.lantern + 1.9),
  ]
}

const windowOf = (length: number): Arch => ({
  ...{ middle: length / 2, width: 1.5, foot: 5.4, spring: 8.2, top: 9.2 },
})
const churchWindow = (length: number): Opening => archedOpening(windowOf(length), 0.35, EDGE, WOOD)

/** Low rooms all around the yard. Nobody sees them from the street, so they are plain. */
function addYard(model: Shaper, own: readonly number[], front: number): void {
  const inner = inset(own, -7)
  model.plate([own], 0.06, STONE)
  const back = own.filter((_, i) => (own[i % 2 ? i : i + 1] ?? 0) < front - 0.5)
  const outer = facadesOf(model, own)
  const court = facadesOf(model, inner)
  outer.forEach((wall, i) => {
    const [a, b] = [wall.place(0, 0, 0), wall.place(wall.length, 0, 0)]
    if (a[1] > front - 0.5 && b[1] > front - 0.5) return
    const inside = court[i]
    if (!inside || back.length === 0) return
    wall.wall(rectangle(0, -0.4, wall.length, UP.yard), yardWindows(wall.length), BRICK)
    addParapet(wall, UP.yard - 0.1, 0.5, EDGE, 0.08)
    const [c, d] = [inside.place(0, 0, 0), inside.place(inside.length, 0, 0)]
    new Facade(model, [d[0], d[1]], [c[0], c[1]]).wall(
      rectangle(0, -0.4, inside.length, UP.yard),
      yardWindows(inside.length),
      PLASTER,
    )
    model.plate([[a[0], a[1], b[0], b[1], d[0], d[1], c[0], c[1]]], UP.yard, ROOF)
  })
}

const yardWindows = (length: number): Opening[] => {
  const count = Math.floor(length / 4.2)
  return Array.from({ length: count }, (_, i) =>
    archedOpening(
      {
        ...{ middle: ((i + 0.5) / count) * length, width: 1.3, foot: 3 },
        ...{ spring: 4.3, top: 4.9, style: 'segment' },
      },
      ...([0.2, EDGE, DARK_ROOM] as const),
    ),
  )
}

/** Shops below pointed windows in deep frames of brick, and a wide band of glazed net above them. */
function addShops(model: Shaper, left: number, right: number, front: number): void {
  const walls = addHall(model, block(left, front - SHOPS, right, front), {
    ...{ high: UP.street, wall: BRICK, edge: EDGE, roof: ROOF },
  })
  const [wall] = walls
  if (!wall) return
  const bays = Math.max(1, Math.round(wall.length / 2.9))
  const bay = wall.length / bays
  wall.raised([rectangle(0, 4.5, wall.length, UP.street - 0.5)], 0, 0.05, NET)
  wall.raised([rectangle(0, UP.street - 0.5, wall.length, UP.street - 0.2)], 0, 0.16, EDGE)
  for (let i = 0; i < bays; i++) {
    const middle = (i + 0.5) * bay
    const shape: Arch = { middle, width: 1.25, foot: 3.1, spring: 4.15, top: 4.85 }
    wall.sheet([arch(shape)], DARK_ROOM, 0.08)
    for (const [wide, out] of [
      [0.5, 0.14],
      [0.28, 0.26],
    ] as const)
      addArchFrame(wall, shape, wide, out, out > 0.2 ? EDGE : SHADE)
    wall.box(middle, 3.1, 0.09, [0.06, 0.04, 1.6], WOOD)
    wall.box(middle, 0.05, 0.01, [bay * 0.82, 0.03, 2.5], DARK_ROOM)
    addAwning(model, wall, middle, bay * 0.9, AWNINGS[(i * 7 + bays) % AWNINGS.length] ?? WOOD)
  }
}

function addAwning(model: Shaper, wall: Facade, middle: number, wide: number, stuff: Stuff): void {
  const [a, b] = [middle - wide / 2, middle + wide / 2]
  const slope = [
    wall.place(a, 2.45, 1.25),
    wall.place(b, 2.45, 1.25),
    wall.place(b, 2.95, 0.05),
    wall.place(a, 2.95, 0.05),
  ]
  model.face(slope, stuff)
  model.face([...slope].reverse(), SHADE)
}

/** A high brick arch with many steps, and the real door of the yard behind it. */
function addGate(model: Shaper, front: number): void {
  const wide = GATE.to - GATE.from
  const gate = new Facade(model, [GATE.from, front + 0.15], [GATE.to, front + 0.15])
  const shape: Arch = { middle: wide / 2, width: 3.5, foot: -0.3, spring: 4.6, top: 6.7 }
  const passage = (): Opening => archedOpening(shape, 0.8, EDGE, null)
  const outline = rectangle(0, -0.4, wide, UP.gate)
  gate.wall(outline, [passage()], PLASTER)
  for (const [broad, out] of [
    [0.75, 0.1],
    [0.5, 0.2],
    [0.25, 0.3],
  ] as const)
    addArchFrame(gate, shape, broad, out, out === 0.2 ? SHADE : EDGE)
  addParapet(gate, UP.gate - 0.1, 0.3, EDGE, 0.1)
  const back = gate.behind(0.8)
  back.wall(outline, [], PLASTER)
  for (const along of [0, wide]) {
    const [p, q] = [gate.place(along, 0, 0), gate.place(along, 0, -0.8)]
    const side = along
      ? new Facade(model, [p[0], p[1]], [q[0], q[1]])
      : new Facade(model, [q[0], q[1]], [p[0], p[1]])
    side.wall(rectangle(0, -0.4, 0.8, UP.gate), [], PLASTER)
  }
  const inner = new Facade(model, [GATE.from, front - 0.6], [GATE.to, front - 0.6])
  const door: Arch = { middle: wide / 2, width: 2.5, foot: -0.3, spring: 2.1, top: 3.1 }
  inner.sheet([rectangle(0, -0.4, wide, UP.gate - 0.5)], PLASTER, 0)
  inner.sheet([arch(door)], DARK_ROOM, 0.03)
  addArchFrame(inner, door, 0.35, 0.16, BRICK)
  addCrossOn(inner, wide / 2, 3.75)
}

/** A plain cross of pale stone above the door. */
function addCrossOn(wall: Facade, along: number, up: number): void {
  wall.box(along, up, 0, [0.16, 0.12, 1.15], STONE)
  wall.box(along, up + 0.66, 0, [0.72, 0.12, 0.16], STONE)
}

/** A half dome on a ring of windows, and a lantern with a cross. */
function addMainDome(model: Shaper, [x, y]: readonly [number, number], radius: number): void {
  model.turned(
    [x, y, UP.church - 0.1],
    [
      [0, radius + 1],
      [0.7, radius + 1],
      [UP.drum - UP.church + 0.1, radius + 0.25],
    ],
    40,
    PLASTER,
  )
  addDrum(model, [x, y], radius + 0.25, 24, (side, i) => {
    const open = i % 2 === 0
    const shape: Arch = {
      ...{ middle: side.length / 2, width: open ? 0.86 : 1, foot: UP.drum + 0.45 },
      ...{ spring: UP.dome - 1.2, top: UP.dome - 0.5 },
    }
    side.wall(
      rectangle(0, UP.drum - 0.1, side.length, UP.dome),
      [archedOpening(shape, open ? 0.24 : 0.07, SHADE, open ? WOOD : BRICK)],
      BRICK,
    )
    side.raised([rectangle(0, UP.dome - 0.24, side.length, UP.dome)], -0.1, 0.18, EDGE)
    if (open)
      for (let row = 0; row < 7; row++)
        side.box(shape.middle, shape.foot + 0.1 + row * 0.33, -0.22, [0.8, 0.05, 0.08], SHADE)
  })
  model.turned(
    [x, y, UP.dome - 0.02],
    [
      [0, radius + 0.4],
      [0.1, radius - 0.35],
      [0.5, radius - 0.4],
    ],
    48,
    EDGE,
  )
  addDome(model, [x, y, UP.dome + 0.4], {
    ...{ radius: radius - 0.5, high: UP.top - UP.dome - 0.4, stuff: DOME },
    ...{ sides: 48, belly: 1, shoulder: 0.56, finial: 0 },
  })
  addLantern(model, [x, y])
}

function addLantern(model: Shaper, [x, y]: readonly [number, number]): void {
  const foot = UP.top - 0.35
  const radius = 1.25
  addDrum(model, [x, y], radius, 8, (side) => {
    const shape: Arch = {
      ...{ middle: side.length / 2, width: 0.52, foot: foot + 0.3 },
      ...{ spring: UP.lantern - 1.5, top: UP.lantern - 1 },
    }
    side.wall(
      rectangle(0, foot, side.length, UP.lantern - 0.7),
      [archedOpening(shape, 0.16, SHADE, WOOD)],
      BRICK,
    )
  })
  model.turned(
    [x, y, UP.lantern - 0.72],
    [
      [0, radius + 0.24],
      [0.14, radius + 0.24],
      [0.45, radius * 0.86],
      [0.85, radius * 0.5],
      [1.02, 0.36],
      [1.5, 0.34],
      [1.51, 0.02],
    ],
    16,
    DOME,
  )
  const up = UP.lantern + 0.7
  model.box([x, y, up], [0.2, 0.2, 1.75], STONE)
  model.box([x, y, up + 1], [1.3, 0.2, 0.2], STONE, { floor: true })
}
