import { addFence } from '../kit/fence.ts'
import type { Facade } from '../kit/facade.ts'
import { addHall, addStepped, block, longest, wallsFacing } from '../kit/hall.ts'
import { addMinaret, type Minaret } from '../kit/minaret.ts'
import { BRICK, CAP, EDGE, GLAZED, IRON, NAVY, ROOF, TURQUOISE } from '../kit/old-brick.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addDrum,
  addFinial,
  archedOpening,
  DARK_ROOM,
} from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { carved, smooth, tiles } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder, type Solid } from '../model.ts'

const WHITE = smooth('#ece8dc')
const PANEL = carved('#8d6a4c', 0.45)
const GREEN_NET = tiles('studs', '#2f8f80', 0.5)
const ZIGZAG = 1.15
const RAIL = tiles('flowers', '#4a62b0', 0.8)

/** Measured in the photo of 2023. The dome, 7 m wide on the map, gives the scale. Its tip is cut off there. */
const UP = { wall: 6, tower: 6.3, dome: 7.9, tip: 11.9 } as const
const TOWER = 1.55
const FENCE = { post: BRICK, edge: EDGE, bars: smooth('#26282a') } as const
const MINARET: Minaret = {
  ...{ foot: 6.95, galleries: [{ comb: 13.4, floor: 14.7, rail: 15.9, radius: 1.78 }] },
  ...{ radii: [1.33, 1.08], neck: 18.9, cap: 19.7, tip: 21.4, band: 0.85 },
  stuff: {
    ...{ shaft: tiles('lozenges', '#59b5ae', 1.15), band: tiles('border', '#3a7fa0', 0.8) },
    ...{ comb: tiles('plain', '#a98f5f', 1), shade: GLAZED, rail: RAIL },
    ...{ collar: tiles('border', '#4a62b0', 0.7), cap: CAP, finial: IRON },
  },
}

/** جامع الأزبك: small and colourful, behind the fence at the end of شارع الرشيد. */
export const buildAzbak: ModelBuilder = (site, { main, near, far }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [0.67, 0.74], main)
  const own = model.localRing(ring)
  const walls = addHall(model, own, { high: UP.wall, wall: BRICK, edge: EDGE, roof: ROOF })
  for (const wall of walls) addStepped(wall, UP.wall + 0.18, [0.62, 0.7], WHITE)
  const front = longest(wallsFacing(walls))
  addFront(front)
  const porch = addPorch(model, front)

  const [dome] = site.rounds
  if (!dome) throw new Error('The dome of جامع الأزبك is not on the map')
  const place = model.local(dome.x, dome.y)
  addZigzagDome(model, place, dome.radius)

  // Two towers with eight sides stand on the ends of the front, and the left one carries the minaret.
  const towers = [0.95, front.length - 0.95].map((along): readonly [number, number] => {
    const [right, out] = front.place(along, 0, -0.95)
    return [right, out]
  })
  for (const tower of towers) addTower(model, tower)
  const [left = [0, 0]] = towers
  const fences = (site.walls ?? []).flatMap((line) =>
    addFence(model, { near: model.into(near), far: model.into(far) }, model.localRing(line), FENCE),
  )
  addMinaret(model, model.into(near), left, MINARET)
  return [
    ...fences,
    { ring, foot: -0.5, top: UP.wall },
    porch,
    roundOf(model, place, dome.radius, UP.wall, UP.tip),
    ...towers.map((tower) => roundOf(model, tower, TOWER, -0.5, UP.tower)),
    roundOf(model, left, MINARET.radii[0] ?? 1, UP.tower, MINARET.tip),
  ]
}

/** Dark carved fields, a long blue strip, and small white arches. */
function addFront(wall: Facade): void {
  const { length } = wall
  wall.raised([rectangle(2.7, 4.95, length - 2.7, 5.7)], 0, 0.08, NAVY)
  for (const along of [2.9, length - 4.5])
    wall.raised(
      [rectangle(along, 5.05, along + 1.6, 5.6)],
      0,
      0.11,
      tiles('border', TURQUOISE, 0.55),
    )
  for (const [from, to] of [
    [2.9, 6.9],
    [length - 6.9, length - 2.9],
  ] as const) {
    wall.raised([rectangle(from, 2, to, 4.6)], 0, 0.05, PANEL)
    addWhiteArches(wall, (from + to) / 2, 0.35, [0.95, 1.5], 3)
  }
  addWhiteArches(wall, length / 2 - 0.9, 3.55, [0.55, 1.15], 3)
}

function addWhiteArches(
  wall: Facade,
  middle: number,
  foot: number,
  [wide, high]: readonly [number, number],
  count: number,
): void {
  for (let i = 0; i < count; i++) {
    const shape: Arch = {
      ...{ middle: middle + (i - (count - 1) / 2) * (wide + 0.18), width: wide, foot },
      ...{ spring: foot + high - wide * 0.6, top: foot + high, style: 'round' },
    }
    wall.sheet([arch(shape)], DARK_ROOM, 0.03)
    addArchFrame(wall, shape, 0.09, 0.09, WHITE)
  }
}

/** The white porch before the door. */
function addPorch(model: Shaper, wall: Facade): Solid {
  const [wide, out, high] = [5.2, 1.7, 3.15]
  const start = (wall.length - wide) / 2 + 0.6
  const [a, b] = [wall.place(start, 0, out), wall.place(start + wide, 0, out)]
  const sides = [a[0], a[1] - out, b[0], a[1]] as const
  const walls = addHall(model, block(...sides), {
    ...{ high, wall: WHITE, edge: WHITE, roof: ROOF },
    openings: (side) => {
      const count = Math.max(1, Math.round(side.length / 1.7))
      return Array.from({ length: count }, (_, i) =>
        archedOpening(
          {
            ...{ middle: ((i + 0.5) / count) * side.length, width: 1.15, foot: -0.3 },
            ...{ spring: 1.6, top: 2.2, style: 'round' },
          },
          ...([0.35, WHITE, DARK_ROOM] as const),
        ),
      )
    },
  })
  for (const side of walls) addStepped(side, high + 0.18, [0.5, 0.55], WHITE)
  return blockOf(model, sides, -0.5, high)
}

/** Covered with a green net of tiles. A short pyramid leads to the round shaft. */
function addTower(model: Shaper, [right, front]: readonly [number, number]): void {
  const turned = { facets: true, from: Math.PI / 8 } as const
  model.turned(
    [right, front, -0.4],
    [
      [0, TOWER],
      [UP.tower - 0.1, TOWER],
    ],
    8,
    GREEN_NET,
    turned,
  )
  model.turned(
    [right, front, UP.tower - 0.5],
    [
      [0, TOWER + 0.07],
      [0.42, TOWER + 0.07],
    ],
    8,
    GLAZED,
    turned,
  )
  model.turned(
    [right, front, UP.tower - 0.5 + 0.4],
    [
      [0, TOWER + 0.07],
      [0.75, 1.34],
      [0.76, 0.02],
    ],
    8,
    GREEN_NET,
    turned,
  )
}

/** Zigzag lines in dark blue, turquoise and the colour of brick, above upright stripes. */
function addZigzagDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  addDrum(model, [right, front], radius - 0.03, 28, (side, i) => {
    const outline = rectangle(0, UP.wall - 0.05, side.length, UP.dome)
    side.wall(outline, [], NAVY)
    const middle = side.length / 2
    const field: Arch = { middle, width: 0.42, foot: UP.wall, spring: 7.4, top: 7.75 }
    side.sheet([arch(field)], i % 7 === 3 ? DARK_ROOM : tiles('plain', '#b06b3f', 1), 0.03)
    addArchFrame(side, field, 0.05, 0.05, GLAZED)
  })
  const high = UP.tip - UP.dome
  addDome(model, [right, front, UP.dome - 0.02], {
    ...{ radius, high, stuff: tiles('zigzag', '#3fa6a0', ZIGZAG), motifs: 30 * ZIGZAG },
    ...{ sides: 60, belly: 1.07, shoulder: 0.66, finial: 0 },
  })
  model.turned(
    [right, front, UP.tip - 0.42],
    [
      [0, 1.02],
      [0.3, 0.5],
      [0.5, 0.02],
    ],
    24,
    GLAZED,
  )
  addFinial(model, [right, front, UP.tip], 1.5, IRON)
}
