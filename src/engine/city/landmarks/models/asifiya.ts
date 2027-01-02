import type { Facade, Opening } from '../kit/facade.ts'
import { addHall, block, longest, wallsFacing } from '../kit/hall.ts'
import { addMinaret, type Minaret } from '../kit/minaret.ts'
import {
  BRICK,
  CAP,
  EDGE,
  GLAZED,
  IRON,
  NAVY,
  PLASTER,
  RELIEF,
  ROOF,
  TURQUOISE,
  YELLOW,
} from '../kit/old-brick.ts'
import { arch, domeRings, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addFinial, archedOpening, DARK_GLASS } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { tiles } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

/** Measured in two photos. The domes, 10.1 m wide on the map, give the scale. */
const UP = { wall: 6.5, hall: 9.1, tip: 13.7 } as const
/** The upper part stands a little behind the lower wall, and ends behind the two domes. */
const HALL = { inset: 1.4, deep: 17.5 } as const
/** World metres. Not on the map: two photos look at it from different sides, and it is right to about 4 m. */
const PLACE = { x: -1785.6, y: 1252.2 } as const
const MINARET: Minaret = {
  foot: 6.4,
  galleries: [
    { comb: 12.7, floor: 14.4, rail: 15.6, radius: 2.3 },
    { comb: 19.5, floor: 21.1, rail: 22.2, radius: 1.95 },
  ],
  ...{ radii: [1.6, 1.42, 1.12], neck: 25, cap: 25.6, tip: 27.5, band: 0.9 },
  stuff: {
    ...{ shaft: tiles('lozenges', '#3a7f8c', 0.95), upper: tiles('slanted', TURQUOISE, 0.8) },
    ...{ band: tiles('border', TURQUOISE, 0.8), comb: EDGE, shade: GLAZED, rail: YELLOW },
    ...{ collar: YELLOW, cap: CAP, finial: IRON },
  },
}
const DOME = tiles('plain', '#2fa9b4', 1)
const TEETH = tiles('zigzag', '#2fa9b4', 0.8, true)

/** جامع الآصفية: two equal turquoise domes on the other side of the road from جامع الوزير. */
export const buildAsifiya: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-0.66, -0.75], main)
  const own = model.localRing(ring)
  const { front } = extentOf(own)
  const walls = addHall(model, own, {
    ...{ high: UP.wall, wall: BRICK, edge: EDGE, roof: ROOF, openings: panels },
  })
  for (const wall of walls) addPanels(wall)

  const face = longest(wallsFacing(walls))
  const [from, to] = [face.place(0, 0, 0)[0], face.place(face.length, 0, 0)[0]]
  const sides = [from + HALL.inset, front - HALL.deep, to - HALL.inset, front - HALL.inset] as const
  const upper = addHall(model, block(...sides), {
    ...{ foot: UP.wall - 0.2, high: UP.hall, wall: BRICK, edge: EDGE, roof: ROOF },
    openings: (wall) => upperWindows(wall).map((w) => archedOpening(w, 0.3, EDGE, DARK_GLASS)),
  })
  // The prayer niche shows outside as a flat box in the middle of the front.
  const middle = longest(wallsFacing(upper))
  middle.box(middle.length / 2 + 0.9, UP.wall - 0.1, 0, [4.8, 0.9, UP.hall - UP.wall - 0.6], BRICK)

  const [first, second, small] = site.rounds.map((r) => ({ ...r, at: model.local(r.x, r.y) }))
  if (!first || !second || !small) throw new Error('The domes of الآصفية are not on the map')
  for (const { at, radius } of [first, second]) addLowDome(model, at, radius)
  model.turned([...small.at, UP.wall - 0.05], domeRings(small.radius, 1.9), 28, PLASTER)
  const minaret = model.local(PLACE.x, PLACE.y)
  addMinaret(model, model.into(near), minaret, MINARET)
  return [
    { ring, foot: -0.5, top: UP.wall },
    blockOf(model, sides, UP.wall, UP.hall),
    ...[first, second].map(({ at, radius }) => roundOf(model, at, radius * 0.8, UP.hall, UP.tip)),
    roundOf(model, minaret, 1.6, UP.wall, MINARET.tip),
  ]
}

const bays = (wall: Facade): Arch[] => {
  const count = wall.length < 5 ? 0 : Math.round(wall.length / 5.4)
  return Array.from({ length: count }, (_, i): Arch => ({
    ...{ middle: ((i + 0.5) / count) * wall.length, width: 2.3 },
    ...{ foot: 0.6, spring: 3.3, top: 4.9 },
  }))
}

const panels = (wall: Facade): Opening[] =>
  bays(wall).map((shape) => archedOpening(shape, 0.3, EDGE, BRICK))

/** Every window stands in a sunken arch, below a field of cut brick with a turquoise edge. */
function addPanels(wall: Facade): void {
  for (const shape of bays(wall)) {
    const { middle } = shape
    const window: Arch = { ...shape, width: 1.25, foot: 1, spring: 2.9, top: 3.8 }
    wall.sheet([arch(window)], DARK_GLASS, -0.27)
    addArchFrame(wall, window, 0.12, -0.2, EDGE)
    wall.raised([rectangle(middle - 1.35, 5, middle + 1.35, 6.05)], 0, 0.05, RELIEF)
    wall.raised([rectangle(middle - 1.35, 6.05, middle + 1.35, 6.17)], 0, 0.08, GLAZED)
    for (const side of [-1.5, 1.5])
      wall.box(middle + side, -0.3, 0, [0.24, 0.1, UP.wall + 0.1], EDGE)
  }
}

const upperWindows = (wall: Facade): Arch[] => {
  const count = wall.length > 20 ? 2 : 1
  return Array.from({ length: count }, (_, i): Arch => ({
    ...{ middle: ((i + 0.5) / count) * wall.length, width: 1.5 },
    ...{ foot: UP.wall + 0.25, spring: UP.wall + 1.1, top: UP.wall + 2 },
  }))
}

/** Plain turquoise, as in the photo of 2023: white teeth around its foot and a yellow chain below its tip. */
function addLowDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const high = UP.tip - UP.hall
  const rings = domeRings(radius, high, { belly: 0.97, shoulder: 0.62, steps: 16 })
  model.turned([right, front, UP.hall], rings, 56, DOME, { motifs: 40 })
  const ringAt = (from: number, to: number, stuff: typeof DOME, motifs: number): void => {
    const part = rings.filter(([up]) => up >= from * high && up <= to * high)
    const [lowest = [0, 0]] = part
    model.turned(
      [right, front, UP.hall + lowest[0]],
      part.map(([up, wide]) => [up - lowest[0] + 0.012, wide + 0.03]),
      56,
      stuff,
      { motifs },
    )
  }
  ringAt(0, 0.34, TEETH, 36 * 0.8)
  ringAt(0.78, 0.88, YELLOW, 32 * 0.6)
  model.turned(
    [right, front, UP.hall],
    [
      [0, radius + 0.12],
      [0.12, radius + 0.12],
      [0.13, radius - 0.2],
    ],
    48,
    NAVY,
  )
  addFinial(model, [right, front, UP.tip - 0.05], 2.1, IRON)
}
