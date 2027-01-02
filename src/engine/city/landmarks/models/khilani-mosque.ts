import { LATTICES } from '@/engine/city/build/lattices.ts'
import { Facade } from '../kit/facade.ts'
import { addHall, addRope, block, longest, wallsFacing } from '../kit/hall.ts'
import { addMinaret, type Minaret } from '../kit/minaret.ts'
import { EDGE, IRON, ROOF, WOOD } from '../kit/old-brick.ts'
import { arch, domeRings, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addDrum, addFinial, archedOpening, DARK_ROOM } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, polished, smooth, tiles, type Stuff } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#cda866', 0.3)
const PLASTER = smooth('#d3bf97')
/** White vines on dark blue stand in for the verses. We copy no writing. */
const VERSES = tiles('curls', '#27337f', 0.7)
const SKY = tiles('curls', '#4aa3bd', 0.75)
const NAVY = tiles('plain', '#27337f', 1)
const STRIPE = tiles('plain', '#2f8f88', 0.5)
const SCREEN = tiles('net', '#1f8a80', 0.24)
const TURQUOISE = tiles('plain', '#4c827c', 0.8)
const PALE = smooth('#e6e2d4')
const BRONZE = polished('#b58a3c')
const RAILING: Stuff = {
  ...smooth('#4b5a58'),
  detail: (along, up) => [along, up, LATTICES.indexOf('bars'), 1],
}

/** Measured in the photo of 2012: the dome, 10.1 m wide on the map, gives the scale. Wikipedia says 20 m in all. */
const UP = { wall: 7.3, block: 11.2, drum: 12.5, dome: 13.5, tip: 20.6 } as const
/** Half of the square block that carries the dome. */
const BLOCK = 6.1
/** World metres. The minaret is not on the map. Worked out from the same photo, right to about 2 m. */
const PLACE = { x: -315.8, y: 639.5 } as const
const MINARET: Minaret = {
  ...{ foot: UP.wall - 0.2, galleries: [{ comb: 13.1, floor: 14.1, rail: 15, radius: 1.5 }] },
  ...{ radii: [0.98, 0.72], neck: 17.9, cap: 18.3, tip: 19.7, band: 0.9 },
  stuff: {
    ...{ shaft: tiles('slanted', '#4b382d', 1.1), band: VERSES, comb: EDGE, shade: NAVY },
    ...{ rail: WOOD, collar: EDGE, cap: BRONZE, finial: IRON },
  },
  ...{ rows: 3, ribs: 16, finial: 1.3 },
}

/** جامع الخلاني with its shrine: a dark turquoise dome, and walls with a blue band of tiles. */
export const buildKhilaniMosque: ModelBuilder = (site, { main, near, lattice }) => {
  const ring = outlineOf(site)
  // The photo shows the long wall with the door. It looks away from the square, at the yard.
  const model = standOn(ring, [0.33, 0.94], main)
  const fine = model.into(near)
  const walls = addHall(model, model.localRing(ring), {
    ...{ high: UP.wall, wall: BRICK, edge: EDGE, roof: ROOF },
  })
  const front = longest(wallsFacing(walls))
  for (const wall of walls) if (wall.length > 5) addBays(wall, fine, wall === front)

  const [dome] = site.rounds
  if (!dome) throw new Error('The dome of جامع الخلاني is not on the map')
  const place = model.local(dome.x, dome.y)
  const square = [
    ...[place[0] - BLOCK, place[1] - BLOCK],
    ...[place[0] + BLOCK, place[1] + BLOCK],
  ] as [number, number, number, number]
  addHall(model, block(...square), {
    ...{ foot: UP.wall - 0.2, high: UP.block - 0.3, wall: PLASTER, edge: PLASTER, roof: ROOF },
  })
  addTerrace(model, model.into(lattice), place)
  addDome(model, place, dome.radius)
  const minaret = model.local(PLACE.x, PLACE.y)
  addMinaret(model, fine, minaret, MINARET)
  addPavilion(model, minaret)
  return [
    { ring, foot: -0.5, top: UP.wall },
    blockOf(model, square, UP.wall, UP.block),
    roundOf(model, place, dome.radius, UP.block, UP.tip),
    roundOf(model, minaret, 1, UP.wall, MINARET.tip),
  ]
}

/** Turquoise stripes divide the wall. In every field a brick arch stands below blue tiles, around a slim screen. */
function addBays(wall: Facade, shaper: Shaper, door: boolean): void {
  const { length } = wall
  const fine = wall.on(shaper)
  const first = door ? 2.6 : 0
  const count = Math.max(1, Math.round((length - first) / 3.22))
  const pitch = (length - first) / count
  const bays = [
    ...(first ? [[0, first] as const] : []),
    ...Array.from({ length: count }, (_, i) => [first + i * pitch, pitch] as const),
  ]
  wall.raised([rectangle(0, 6.35, length, 7.1)], 0, 0.1, VERSES)
  wall.raised([rectangle(0, 6.22, length, 6.35)], 0, 0.14, EDGE)
  for (const [i, [from, wide]] of bays.entries()) {
    const middle = from + wide / 2
    wall.box(from, 0.5, 0, [0.15, 0.06, 5.7], STRIPE)
    if (door && i === 1) {
      addDoor(wall, shaper, { middle, wide })
      continue
    }
    const shape: Arch = { middle, width: wide - 0.85, foot: 1.35, spring: 3.9, top: 5.25 }
    const field = rectangle(middle - wide / 2 + 0.38, 4.1, middle + wide / 2 - 0.38, 6.12)
    wall.raised([field], 0, 0.05, SKY)
    for (const side of [-1, 1]) {
      const aside = middle + (side * (wide - 0.85)) / 4
      const verse = rectangle(aside - wide * 0.13, 5.45, aside + wide * 0.13, 5.95)
      fine.raised([verse], 0.05, 0.08, VERSES)
    }
    wall.raised([arch(shape)], 0, 0.07, BRICK)
    addArchFrame(wall, shape, 0.16, 0.12, EDGE)
    const window: Arch = { middle, width: 0.95, foot: 1.5, spring: 3.7, top: 4.2 }
    wall.sheet([arch(window)], SCREEN, 0.09)
    addArchFrame(fine, window, 0.12, 0.12, EDGE)
    fine.raised([arch({ middle, width: 0.6, foot: 4.42, spring: 4.6, top: 4.85 })], 0.07, 0.1, NAVY)
    wall.raised([rectangle(middle - wide * 0.38, 0.95, middle + wide * 0.38, 1.28)], 0, 0.06, SKY)
  }
  wall.box(length - 0.08, 0.5, 0, [0.15, 0.06, 5.7], STRIPE)
  wall.raised([rectangle(0, -0.4, length, 0.45)], 0, 0.07, EDGE)
}

/** A rope of brick around a dark blue field, and a grey iron door below it. */
function addDoor(
  wall: Facade,
  shaper: Shaper,
  { middle, wide }: { readonly middle: number; readonly wide: number },
): void {
  const fine = wall.on(shaper)
  const field = rectangle(middle - wide / 2 + 0.3, 4.1, middle + wide / 2 - 0.3, 6.12)
  wall.raised([field], 0, 0.05, SKY)
  const outer: Arch = { middle, width: wide - 0.6, foot: -0.2, spring: 4, top: 5.6 }
  wall.raised([arch(outer)], 0, 0.09, NAVY)
  addArchFrame(wall, outer, 0.16, 0.14, EDGE)
  const inner: Arch = { middle, width: wide - 0.95, foot: -0.2, spring: 3.2, top: 5 }
  wall.raised([arch(inner)], 0, 0.11, VERSES)
  fine.raised([rectangle(middle - 1.05, 2.75, middle + 1.05, 2.9)], 0, 0.2, EDGE)
  wall.box(middle, -0.2, 0.1, [2, 0.04, 2.95], DARK_ROOM)
  for (const side of [-1, 1])
    wall.box(middle + side * 0.5, -0.2, 0.12, [0.94, 0.06, 2.85], smooth('#b9b4a8'))
  const line = arch({ ...inner, width: inner.width + 0.1, top: inner.top + 0.06 })
  addRope(fine, shaper, [...line.slice(2), ...line.slice(0, 2)], 0.09, 0.16, EDGE)
}

/** The roof of the block stands out like a shelf, with an iron railing around it. */
function addTerrace(model: Shaper, lattice: Shaper, [x, y]: readonly [number, number]): void {
  const reach = BLOCK + 0.7
  model.box([x, y, UP.block - 0.3], [reach * 2, reach * 2, 0.3], PLASTER, { floor: true })
  const corners = [
    [x - reach, y + reach],
    [x + reach, y + reach],
    [x + reach, y - reach],
    [x - reach, y - reach],
  ] as const
  corners.forEach((from, i) => {
    const to = corners[(i + 1) % 4] ?? from
    new Facade(lattice, from, to).sheet(
      [rectangle(0, UP.block, reach * 2, UP.block + 0.95)],
      RAILING,
      -0.06,
    )
    model.rod([...from, UP.block + 0.95], [...to, UP.block + 0.95], 0.03, IRON, 4)
  })
}

function addDome(model: Shaper, [x, y]: readonly [number, number], radius: number): void {
  addDrum(model, [x, y], radius, 20, (side, i) => {
    const shape: Arch = {
      ...{ middle: side.length / 2, width: 0.75, foot: UP.block + 0.1 },
      ...{ spring: UP.block + 0.7, top: UP.block + 1.05 },
    }
    side.wall(
      rectangle(0, UP.block - 0.05, side.length, UP.drum),
      i % 2 ? [archedOpening(shape, 0.15, PALE, DARK_ROOM)] : [],
      TURQUOISE,
    )
    if (i % 2) addArchFrame(side, shape, 0.1, 0.05, PALE)
  })
  const ring = (up: number, high: number, out: number, stuff: Stuff, motifs: number): void =>
    model.turned(
      [x, y, up],
      [
        [0, radius + out],
        [high, radius + out],
        [high + 0.01, radius - 0.1],
      ],
      48,
      stuff,
      { motifs },
    )
  ring(UP.drum - 0.05, UP.dome - UP.drum, 0.1, VERSES, 46)
  ring(UP.dome - 0.1, 0.16, 0.16, EDGE, 40)
  model.turned(
    [x, y, UP.dome],
    domeRings(radius, UP.tip - UP.dome, { belly: 1.09, shoulder: 0.66, steps: 16 }),
    56,
    TURQUOISE,
    { motifs: 44 },
  )
  addFinial(model, [x, y, UP.tip - 0.05], 1.9, IRON)
}

/** The gallery of the minaret has wooden posts and a wooden roof, for the shade. */
function addPavilion(model: Shaper, [x, y]: readonly [number, number]): void {
  const [foot, top] = [14.9, 16]
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2
    const [p, q] = [x + Math.cos(angle) * 1.4, y + Math.sin(angle) * 1.4]
    model.rod([p, q, foot], [p, q, top], 0.055, PALE, 4)
  }
  const roof = [
    [-0.02, 1.35],
    [0, 1.85],
    [0.1, 1.85],
    [0.32, 0.8],
  ] as const
  model.turned([x, y, top], roof, 20, WOOD)
}
