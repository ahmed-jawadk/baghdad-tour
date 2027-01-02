import type { Ring } from '@/engine/city/build/lathe.ts'
import type { Facade } from '../kit/facade.ts'
import { addHall, block, wallsFacing } from '../kit/hall.ts'
import { addMinaret, type Minaret } from '../kit/minaret.ts'
import {
  BORDER,
  BRICK,
  CAP,
  EDGE,
  FLOWERS,
  GLAZED,
  NAVY,
  PLASTER,
  ROOF,
  SHADE,
  SILVER,
  TURQUOISE,
  YELLOW,
} from '../kit/old-brick.ts'
import { arch, domeRings, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addDrum,
  addFinial,
  archedOpening,
  DARK_GLASS,
} from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { tiles, type Stuff } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

/** Measured in the photo of 2023, with both domes on the map for the scale. */
const UP = { wall: 7, gate: 8.2, hall: 9, drum: 10.2, bands: 13.9, dome: 17.3, tip: 25.3 } as const
const SMALL = { drum: 9.1, tip: 11.9 } as const
/** World metres. Not on the map. The photo shows it on the edge of the roof, in front of the large dome. */
const PLACE = { x: -2113.7, y: 1768.1 } as const
const MINARET: Minaret = {
  ...{ foot: 7.9, galleries: [{ comb: 16.6, floor: 18.5, rail: 19.7, radius: 1.95 }] },
  ...{ radii: [1.3, 1.05], neck: 23.9, cap: 24.6, tip: 27, band: 0.9 },
  stuff: {
    ...{ shaft: tiles('studs', '#5f9f9a', 0.55), upper: tiles('lozenges', '#a9b0a8', 0.7) },
    ...{ band: BORDER, comb: EDGE, shade: SHADE, rail: tiles('border', '#5a6a72', 0.9) },
    ...{ collar: BORDER, cap: CAP, finial: SILVER },
  },
}
const SKY = '#48a3e0'
const SCROLL = 2.4
const VINES = tiles('vines', SKY, SCROLL)
const PALE = tiles('garden', '#cfd3bd', 0.95)

/** جامع الأحمدية: the large blue dome above the roofs of ساحة الميدان. */
export const buildAhmadiya: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [0.66, 0.75], main)
  const own = model.localRing(ring)
  const walls = addHall(model, own, { high: UP.wall, wall: BRICK, edge: EDGE, roof: ROOF })
  for (const wall of walls) addBlindArches(wall)
  // Three pieces of wall look to the north-east. The left one is the gate.
  const [gate] = wallsFacing(walls)
  if (gate) addGate(model, gate)

  const [large, second, ...tiny] = site.rounds.map((r) => ({ ...r, at: model.local(r.x, r.y) }))
  if (!large || !second) throw new Error('The domes of الأحمدية are not on the map')
  const [x, y] = large.at
  const half = large.radius + 1
  addHall(model, block(x - half, y - half, x + half, y + half), {
    ...{ foot: UP.wall - 0.2, high: UP.hall, wall: BRICK, edge: EDGE, roof: ROOF },
  })
  addLargeDome(model, large.at, large.radius)
  addSmallDome(model, second.at, second.radius)
  for (const { at, radius } of tiny)
    model.turned([...at, UP.wall - 0.05], domeRings(radius, radius * 0.75), 20, PLASTER)

  const minaret = model.local(PLACE.x, PLACE.y)
  model.turned(
    [...minaret, UP.wall - 1],
    [
      [0, 1.75],
      [1.5, 1.75],
      [1.95, 1.34],
    ],
    8,
    BRICK,
    { facets: true, from: Math.PI / 8 },
  )
  addMinaret(model, model.into(near), minaret, MINARET)
  return [
    { ring, foot: -0.5, top: UP.wall },
    blockOf(model, [x - half, y - half, x + half, y + half], UP.wall, UP.hall),
    roundOf(model, large.at, large.radius, UP.hall, UP.tip),
    roundOf(model, second.at, second.radius, UP.wall, SMALL.tip),
    roundOf(model, minaret, 1.75, UP.wall, MINARET.tip),
  ]
}

/** No photo shows the walls below. They get what its neighbours have: flat pointed arches in the brick. */
function addBlindArches(wall: Facade): void {
  const count = wall.length < 3 ? 0 : Math.round(wall.length / 4.2)
  for (let i = 0; i < count; i++) {
    const middle = ((i + 0.5) / count) * wall.length
    const shape: Arch = { middle, width: 2.4, foot: 0.5, spring: 3.4, top: 4.9 }
    addArchFrame(wall, shape, 0.18, 0.1, EDGE)
    wall.sheet([arch({ middle, width: 0.9, foot: 2.4, spring: 3.5, top: 4.1 })], DARK_GLASS, 0.02)
  }
  wall.raised([rectangle(0, 5.7, wall.length, 6.2)], 0, 0.05, NAVY)
}

function addGate(model: Shaper, wall: Facade): void {
  const [wide, out] = [Math.min(7.4, wall.length - 0.6), 0.5]
  const from = (wall.length - wide) / 2
  const [a, b] = [wall.place(from, 0, out), wall.place(from + wide, 0, out)]
  const ring = block(a[0], a[1] - 2.6, b[0], a[1])
  const openings = (side: Facade): ReturnType<typeof archedOpening>[] =>
    side.length > 5 && wallsFacing([side]).length > 0
      ? [archedOpening(gateArch(side), 0.9, EDGE, PLASTER)]
      : []
  const sides = addHall(model, ring, {
    ...{ high: UP.gate, wall: BRICK, edge: EDGE, roof: ROOF, openings },
  })
  const [face] = wallsFacing(sides)
  if (!face) return
  const shape = gateArch(face)
  face.raised(
    [rectangle(0.7, 3.2, wide - 0.7, 6.9), arch({ ...shape, width: 4.3, foot: 3.2, top: 6.2 })],
    0,
    0.06,
    FLOWERS,
  )
  addArchFrame(face, shape, 0.2, 0.1, EDGE)
  face.raised([rectangle(0.3, 7.1, wide - 0.3, 7.7)], 0, 0.08, NAVY)
}

const gateArch = (wall: Facade): Arch => ({
  ...{ middle: wall.length / 2, width: 4, foot: -0.3, spring: 3.6, top: 5.9 },
})

function addLargeDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  // Two broad steps of brick lead from the square to the drum.
  for (const [i, extra] of [0.85, 0.4].entries())
    model.turned(
      [right, front, UP.hall + i * 0.6],
      [
        [0, radius + extra],
        [0.6, radius + extra],
        [0.601, radius - 1],
      ],
      16,
      BRICK,
      { facets: true },
    )
  addDrum(model, [right, front], radius - 0.02, 24, (side, i) => {
    const middle = side.length / 2
    const window: Arch = {
      ...{ middle, width: 1.25, foot: UP.drum + 0.35, spring: UP.drum + 2.2, top: UP.drum + 3 },
    }
    const outline = rectangle(0, UP.drum - 0.1, side.length, UP.bands)
    if (i % 3 === 0) {
      side.wall(outline, [archedOpening(window, 0.35, EDGE, DARK_GLASS)], GLAZED)
      addArchFrame(side, window, 0.12, 0.06, EDGE)
      return
    }
    side.wall(outline, [], i % 3 === 1 ? FLOWERS : YELLOW)
    side.raised([arch({ ...window, width: 1 })], 0, 0.04, i % 3 === 1 ? YELLOW : FLOWERS)
  })
  const ring = (up: number, high: number, out: number, stuff: Stuff, motifs?: number): void =>
    model.turned(
      [right, front, up],
      [
        [0, radius],
        [0, radius + out],
        [high, radius + out],
        [high, radius],
      ],
      56,
      stuff,
      { motifs },
    )
  ring(UP.bands, 0.3, 0.1, GLAZED)
  ring(UP.bands + 0.3, 1.25, 0.06, NAVY)
  ring(UP.bands + 1.55, 0.55, 0.1, BORDER, 76 * 0.6)
  ring(UP.bands + 2.1, 1.3, 0.13, tiles('garden', '#dd9a33', 1.15), 40 * 1.15)
  addDome(model, [right, front, UP.dome], {
    ...{ radius: radius + 0.08, high: UP.tip - UP.dome, stuff: VINES, motifs: 19 * SCROLL },
    ...{ sides: 64, belly: 1.08, shoulder: 0.47, finial: 0 },
  })
  addFinial(model, [right, front, UP.tip - 0.1], 3.6, SILVER)
}

/** Pale tiles with flowers in many colours. In 2025 it stood there, among the bars of a scaffold. */
function addSmallDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const wall: Ring[] = [
    [0, radius],
    [SMALL.drum - UP.wall + 0.05, radius],
  ]
  model.turned([right, front, UP.wall - 0.05], wall, 28, FLOWERS)
  model.turned(
    [right, front, SMALL.drum - 0.4],
    [
      [0, radius + 0.05],
      [0.4, radius + 0.05],
    ],
    28,
    tiles('border', TURQUOISE, 0.4),
  )
  addDome(model, [right, front, SMALL.drum], {
    ...{ radius: radius + 0.05, high: SMALL.tip - SMALL.drum, stuff: PALE, motifs: 14 * 0.95 },
    ...{ sides: 32, finial: 0 },
  })
}
