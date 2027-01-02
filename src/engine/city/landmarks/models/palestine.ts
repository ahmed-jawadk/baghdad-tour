import { facadesOf, type Facade } from '../kit/facade.ts'
import { addHall, block } from '../kit/hall.ts'
import { rectangle, type Arch } from '../kit/outlines.ts'
import { addParapet, archedOpening, DARK_GLASS, DARK_ROOM } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { smooth } from '../kit/stuff.ts'
import { blockOf, outlineOf, standOn, type ModelBuilder } from '../model.ts'

const WALL = smooth('#dccba2')
const PALE = smooth('#e6d8b6')
const OCHRE = smooth('#b98a3c')
const HOOD = smooth('#c9a765')
const DEEP = smooth('#8f6a2e')
const ROOF = smooth('#b9aa8a')
const IRON = smooth('#9a5a4c')

/** 16 floors. Heights are read from two photos, next to the 99 m of فندق عشتار. */
const UP = { cells: 9.2, roof: 54.8, crown: 57, tower: 65 } as const
const FLOORS = 14
const HIGH = (UP.roof - 1.2 - UP.cells) / FLOORS

/** Shares of a long side from left to right, seen from the south: rooms, the smooth tower with the name, rooms. */
const ROOMS = [
  { from: 0.06, to: 0.54, count: 11 },
  { from: 0.66, to: 0.93, count: 6 },
] as const
const TOWER = { from: 0.55, to: 0.65 } as const

/** فندق فلسطين: a thick slab whose long sides are covered with balconies like a honeycomb. */
export const buildPalestine: ModelBuilder = (site, { main }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [0.48, -0.88], main)
  const own = model.localRing(ring)
  model.prism([own], -0.4, UP.roof, WALL)
  model.plate([own], UP.roof, ROOF)
  const walls = facadesOf(model, own)
  const towers: number[][] = []
  for (const wall of walls) {
    addParapet(wall, UP.roof - 0.1, UP.crown - UP.roof, WALL, 0.05)
    if (wall.length < 40) {
      addEnd(wall)
      continue
    }
    const south = wall.place(0, 0, 1)[1] > wall.place(0, 0, 0)[1]
    for (const { from, to, count } of ROOMS)
      addCells(model, wall, south ? [from, to] : [1 - to, 1 - from], count)
    addFoot(wall)
    const [a, b] = south ? [TOWER.from, TOWER.to] : [1 - TOWER.to, 1 - TOWER.from]
    const [p, q] = [wall.place(a * wall.length, 0, 1.3), wall.place(b * wall.length, 0, 1.3)]
    towers.push([p[0], p[1], q[0], q[1]])
  }
  // One tower goes through the slab and stands out on both sides.
  const tower = towers.flat()
  const shaft = tower.length === 8 ? tower : block(3, -11, 10, 11)
  addHall(model, shaft, { high: UP.tower, wall: PALE, edge: PALE, roof: ROOF })
  addRoof(model)
  return [
    { ring, foot: -0.5, top: UP.crown },
    { ring: model.worldRing(shaft), foot: -0.5, top: UP.tower },
    blockOf(model, [-30, -5, -19, 5], UP.crown, 61),
  ]
}

/** One room after the other: a dark opening, and a front of ochre that bulges out below it. */
function addCells(
  model: Shaper,
  wall: Facade,
  [from, to]: readonly [number, number],
  count: number,
): void {
  const start = from * wall.length
  const wide = ((to - from) * wall.length) / count
  wall.sheet(
    [rectangle(start, UP.cells, to * wall.length, UP.cells + FLOORS * HIGH)],
    DARK_ROOM,
    0.03,
  )
  for (let i = 0; i < count; i++) {
    const a = start + i * wide
    for (let floor = 0; floor < FLOORS; floor++)
      addCell(model, wall, a, UP.cells + floor * HIGH, wide)
  }
  // Ribs between the rows keep the cells apart.
  for (let i = 0; i <= count; i++)
    wall.box(start + i * wide, UP.cells - 0.2, 0, [0.26, 0.55, FLOORS * HIGH + 0.4], PALE)
}

function addCell(model: Shaper, wall: Facade, a: number, foot: number, wide: number): void {
  const [l, r] = [a + 0.12, a + wide - 0.12]
  const [p, q] = [a + wide * 0.27, a + wide * 0.73]
  const out = 1.25
  const sill = foot + HIGH * 0.5
  const low = foot + HIGH * 0.2
  const head = foot + HIGH * 0.8
  // The balcony: three sides that lean outwards, with a floor that slopes back to the wall.
  const rim = [
    wall.place(l, sill, 0),
    wall.place(p, sill, out),
    wall.place(q, sill, out),
    wall.place(r, sill, 0),
  ]
  const base = [
    wall.place(l, foot, 0),
    wall.place(p, low, out),
    wall.place(q, low, out),
    wall.place(r, foot, 0),
  ]
  const sides = [OCHRE, OCHRE, DEEP]
  for (let i = 0; i < 3; i++) {
    const [b0, b1, r1, r0] = [base[i], base[i + 1], rim[i + 1], rim[i]]
    if (b0 && b1 && r1 && r0) model.face([b0, b1, r1, r0], sides[i] ?? OCHRE)
  }
  const [bl, bp, bq, br] = base
  if (bl && bp && bq && br) model.face([bl, br, bq, bp], DEEP)
  // The hood above the opening has the same shape upside down, so together they look like an egg.
  const top = foot + HIGH
  const [hp, hq] = [wall.place(p, head, out * 0.8), wall.place(q, head, out * 0.8)]
  const [tl, tr] = [wall.place(l, top, 0), wall.place(r, top, 0)]
  const [kl, kr] = [wall.place(l, head - 0.25, 0), wall.place(r, head - 0.25, 0)]
  model.face([hp, hq, tr, tl], HOOD)
  model.face([kl, hp, tl], OCHRE)
  model.face([hq, kr, tr], DEEP)
  model.face([kl, kr, hq, hp], DEEP)
}

/** Pointed openings of the halls on the ground. */
function addFoot(wall: Facade): void {
  const { length } = wall
  const count = Math.floor(length / 4.4)
  wall.raised([rectangle(0, 7.6, length, 8.3)], 0, 0.8, PALE)
  for (let i = 0; i < count; i++) {
    const shape: Arch = {
      ...{ middle: ((i + 0.5) / count) * length, width: 2.4, foot: 0.2, spring: 4, top: 5.6 },
    }
    wall.raised([archedOpening(shape, 0, WALL, null).shape], 0, 0.05, DARK_GLASS)
    wall.box(shape.middle + length / count / 2, -0.2, 0, [0.7, 0.7, 7.8], PALE)
  }
}

/** Both ends are smooth, with one column of small balconies. */
function addEnd(wall: Facade): void {
  const { length } = wall
  if (length < 7) return
  for (let floor = 0; floor < FLOORS; floor++) {
    const foot = UP.cells + floor * HIGH
    wall.box(length / 2, foot + 0.95, 0.01, [2.5, 0.04, HIGH - 1.1], DARK_ROOM)
    wall.box(length / 2, foot, 0, [2.9, 1.1, 1.05], OCHRE)
    wall.box(length / 2, foot - 0.18, 0, [3.1, 1.25, 0.18], PALE)
  }
}

/** A room of glass above the western end, and three aerials. */
function addRoof(model: Shaper): void {
  const room = block(-30, -5, -19, 5)
  for (const wall of addHall(model, room, {
    ...{ foot: UP.roof, high: 61, wall: WALL, edge: PALE, roof: ROOF },
  })) {
    wall.sheet([rectangle(0.4, 58, wall.length - 0.4, 60.2)], DARK_GLASS, 0.03)
    for (let i = 0; i <= 4; i++) wall.box((i / 4) * wall.length, 57.4, 0, [0.4, 0.5, 3.4], PALE)
  }
  for (const [x, high] of [
    [-9, 21],
    [-1, 24],
    [14, 19],
  ] as const)
    model.rod([x, 0, UP.roof], [x, 0, UP.roof + high], 0.34, IRON, 4, 0.08)
}
