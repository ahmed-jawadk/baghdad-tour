import type { Facade } from '../kit/facade.ts'
import { addHall, block, longest, wallsFacing } from '../kit/hall.ts'
import { addMinaret, type Minaret } from '../kit/minaret.ts'
import {
  BORDER,
  BRICK,
  CAP,
  EDGE,
  FLOWERS,
  GLAZED,
  IRON,
  NAVY,
  PLASTER,
  ROOF,
  TURQUOISE,
  WOOD,
  YELLOW,
} from '../kit/old-brick.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addDome, archedOpening, DARK_ROOM, standBefore } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { smooth, tiles } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

/** Measured in two photos of 2023. The dome, 5.9 m wide on the map, gives the scale. */
const UP = { front: 5.9, block: 6.3, hall: 7.9, drum: 9.4, dome: 13.7 } as const
/** World metres. The minaret is not on the map. It stands above the southern corner of the front. */
const PLACE = { x: -1861.6, y: 1272.3 } as const
const SHAFT = tiles('slanted', TURQUOISE, 0.85)
const MINARET: Minaret = {
  ...{ foot: 7.6, galleries: [{ comb: 15.3, floor: 17, rail: 18.1, radius: 2.06 }] },
  ...{ radii: [1.34, 1.12], neck: 21, cap: 21.7, tip: 23.3, band: 1.3 },
  stuff: {
    ...{ shaft: SHAFT, band: YELLOW, comb: EDGE, shade: GLAZED, rail: YELLOW },
    ...{ collar: YELLOW, cap: CAP, finial: IRON },
  },
}
const NET = tiles('net', '#b59467', 0.62)
const SHELTER = { high: 2.5, sheet: smooth('#d9d8d2'), post: smooth('#6b5a48') } as const

/** جامع الوزير: the first minaret on the left when you come over جسر الشهداء from الكرخ. */
export const buildWazir: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [0.8, -0.6], main)
  const fine = model.into(near)
  const own = model.localRing(ring)
  const { left, front } = extentOf(own)
  const walls = addHall(model, own, { high: UP.front, wall: BRICK, edge: EDGE, roof: ROOF })
  addFront(longest(wallsFacing(walls)))

  const hall = outlineOf(site, 1)
  addHall(model, model.localRing(hall), {
    ...{ foot: UP.front - 0.2, high: UP.hall, wall: BRICK, edge: EDGE, roof: ROOF },
  })
  const minaret = model.local(PLACE.x, PLACE.y)
  addBlock(model, left, front, minaret)
  addMinaret(model, fine, minaret, MINARET)

  const [dome] = site.rounds
  if (!dome) throw new Error('The dome of جامع الوزير is not on the map')
  const at = model.local(dome.x, dome.y)
  addBrickDome(model, at, dome.radius)
  const shelter = outlineOf(site, 2)
  addShelter(model, model.localRing(shelter))
  return [
    { ring, foot: -0.5, top: UP.front },
    { ring: hall, foot: UP.front, top: UP.hall },
    roundOf(model, at, dome.radius, UP.hall, UP.dome),
    roundOf(model, minaret, 1.4, UP.front, MINARET.tip),
    blockOf(model, [left, front - 1, left + BLOCK.wide, front + BLOCK.out], -0.5, UP.block),
    { ring: shelter, foot: SHELTER.high - 0.1, top: SHELTER.high + 0.2 },
  ]
}

/** Seen from the bridge: a door below blue tiles, and two low windows with turquoise frames. */
function addFront(wall: Facade): void {
  const door: Arch = { middle: 8.6, width: 1.9, foot: -0.3, spring: 2.5, top: 3.5 }
  wall.raised([rectangle(7.3, -0.3, 9.9, 4.5)], 0, 0.1, FLOWERS)
  wall.sheet([arch(door)], WOOD, 0.13)
  addArchFrame(wall, door, 0.16, 0.18, EDGE)
  for (const middle of [12.6, 16]) {
    wall.raised([rectangle(middle - 1, 1.2, middle + 1, 3.1)], 0, 0.07, GLAZED)
    const window: Arch = { middle, width: 1.1, foot: 1.2, spring: 1.9, top: 2.6 }
    wall.sheet([arch(window)], DARK_ROOM, 0.1)
    addArchFrame(wall, window, 0.12, 0.14, EDGE)
  }
}

/** The thick block that carries the minaret. Its great arch is walled up. */
const BLOCK = { wide: 5.9, out: 0.5 } as const

function addBlock(
  model: Shaper,
  left: number,
  front: number,
  [right, out]: readonly [number, number],
): void {
  const { wide } = BLOCK
  const ring = block(left - 0.1, front - 5.4, left + wide, front)
  const walls = addHall(model, ring, { high: UP.block, wall: BRICK, edge: EDGE, roof: ROOF })
  const wall = standBefore(model, longest(wallsFacing(walls)), 0, wide + 0.1, BLOCK.out)
  const face = rectangle(0, -0.4, wall.length, UP.block)
  const shape: Arch = { middle: wall.length / 2, width: 4.5, foot: -0.3, spring: 2.5, top: 4.5 }
  wall.wall(face, [archedOpening(shape, 0.35, EDGE, PLASTER)], FLOWERS)
  wall.edge(face, -BLOCK.out, 0, BRICK)
  addArchFrame(wall, shape, 0.14, 0.05, GLAZED)
  for (const from of [0, wall.length - 0.5])
    wall.raised([rectangle(from, -0.4, from + 0.5, 5.2)], 0, 0.07, EDGE)
  for (const from of [0.6, wall.length - 2.2])
    wall.raised([rectangle(from, 4.75, from + 1.6, 5.15)], 0, 0.06, NAVY)
  // The cornice stands out on small brackets.
  wall.raised(
    [rectangle(-0.25, UP.block - 0.3, wall.length + 0.25, UP.block + 0.1)],
    -1,
    0.35,
    EDGE,
  )
  for (let i = 0; i < 9; i++)
    wall.box(0.35 + (i * (wall.length - 0.7)) / 8, UP.block - 0.75, 0, [0.3, 0.28, 0.45], EDGE)
  // A pyramid without its top leads from the square block to the round shaft.
  model.box([right, out, UP.block - 0.1], [3.7, 3.7, 1.45], PLASTER, { top: [0.74, 0.74] })
}

function addBrickDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const ring = (up: number, high: number, out: number, stuff: typeof NET): void =>
    model.turned(
      [right, front, up],
      [
        [0, radius + out],
        [high, radius + out],
      ],
      36,
      stuff,
    )
  ring(UP.hall - 0.1, UP.drum - UP.hall + 0.1, 0, NET)
  ring(UP.drum - 0.55, 0.12, 0.05, GLAZED)
  ring(UP.drum - 0.43, 0.38, 0.03, BORDER)
  addDome(model, [right, front, UP.drum - 0.05], {
    ...{ radius: radius + 0.02, high: UP.dome - UP.drum, stuff: NET, motifs: 30 * 0.62 },
    ...{ belly: 1.06, shoulder: 0.64, finial: 0 },
  })
  addDomeRod(model, [right, front, UP.dome - 0.05])
}

const addDomeRod = (model: Shaper, [right, front, up]: readonly [number, number, number]): void => {
  model.rod([right, front, up], [right, front, up + 1.7], 0.04, IRON, 5, 0.01)
  for (const [high, size] of [
    [0.25, 0.2],
    [0.65, 0.15],
    [1, 0.11],
  ] as const)
    model.turned(
      [right, front, up + high - size],
      [
        [0, 0.01],
        [size, size],
        [size * 2, 0.01],
      ],
      8,
      IRON,
    )
}

/** A long roof of corrugated sheets on posts, where people park between the mosque and the bridge. */
function addShelter(model: Shaper, ring: readonly number[]): void {
  const { high, sheet, post } = SHELTER
  model.prism([ring], high, high + 0.12, sheet, sheet)
  model.plate([ring], high, sheet, true)
  for (let i = 0; i < ring.length; i += 2) {
    const [ax = 0, ay = 0] = ring.slice(i, i + 2)
    const [bx = 0, by = 0] = [ring[(i + 2) % ring.length], ring[(i + 3) % ring.length]]
    const count = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 5))
    for (let k = 0; k < count; k++) {
      const [x, y] = [ax + ((bx - ax) * k) / count, ay + ((by - ay) * k) / count]
      model.rod([x * 0.995, y * 0.995, -0.2], [x * 0.995, y * 0.995, high + 0.02], 0.06, post)
    }
  }
}
