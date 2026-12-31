import { reversed, turn } from '@/shared/outline.ts'
import { Facade, facadesOf, type Opening } from '../kit/facade.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addParapet, archedOpening, DARK_ROOM } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, carved, polished, smooth, woven } from '../kit/stuff.ts'
import { blockOf, outlineOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#c9a578', 0.4)
const EDGE = brick('#d6b68a', 0.66)
const PATTERN = carved('#c29d6c', 0.5)
const FINE = carved('#caa778', 0.26)
const ZIGZAG = woven('#c8a374', 0.44)
const WOOD = smooth('#603a22')
const ROOF = smooth('#c6b092')
const PAVING = smooth('#c9b594')
const STONE = smooth('#b9a690')

/** Read from a photo of the front, whose length on the map gives the scale. */
const UP = { roof: 8.2, floor: 4.2, portal: 10.8 } as const
const PORTAL = {
  /** The entrance on the map: https://www.openstreetmap.org/node/11711836563 */
  ...{ x: -2335.2, y: 1687.3 },
  /** The map has a gap of 6.9 m in the wall, and the portal fills it and stands a little forward. */
  ...{ wide: 5.7, step: 0.6, out: 0.95, deep: 1.7 },
} as const
/** The large hall that opens to the courtyard, from the photo of the courtyard. */
const HALL = { wide: 5.6, frame: 0.55, spring: 4.7, top: 7.1, deep: 5 } as const

/** القصر العباسي: a closed wall of zigzag brick with one great portal, and two floors of arches around a courtyard. */
export const buildAbbasidPalace: ModelBuilder = (site, { main }) => {
  const outside = outlineOf(site)
  const court = site.shapes[0]?.[1]
  if (!court) throw new Error('The courtyard of the Abbasid Palace is not on the map')
  // The entrance is in the wall that looks at the river, to the south-west.
  const model = standOn(outside, [-0.6, -0.8], main)
  const own = model.localRing(outside)
  const yard = model.localRing(court)
  model.plate([own, yard], UP.roof - 0.4, ROOF)
  const [right, front] = model.local(PORTAL.x, PORTAL.y)
  for (const wall of facadesOf(model, own)) {
    const [x, y] = wall.place(wall.length / 2, 0, 0)
    if (Math.hypot(x - right, y - front) > 1.5) addOuterWall(wall)
  }
  addPortal(model.at(right, front))
  // Seen from the courtyard, its walls run the other way round.
  const inside = turn(yard) > 0 ? yard : reversed(yard)
  const sides = facadesOf(model, inside)
  // The large hall is opposite the entrance.
  const [far] = [...sides].sort(
    (a, b) => a.place(a.length / 2, 0, 0)[1] - b.place(b.length / 2, 0, 0)[1],
  )
  for (const wall of sides) addCourtWall(wall, wall === far)
  model.plate([yard], 0.05, PAVING)
  addBasin(model, middleOf(yard))
  const half = PORTAL.wide / 2 + PORTAL.step
  return [
    { ring: outside, foot: -0.5, top: UP.roof },
    { ring: court, foot: -0.5, top: UP.roof },
    blockOf(model.at(right, front), [-half, -PORTAL.deep, half, PORTAL.out], -0.5, UP.portal),
  ]
}

const middleOf = (ring: readonly number[]): [number, number] => {
  const count = ring.length / 2
  const mean = (odd: number): number =>
    ring.reduce((sum, v, i) => (i % 2 === odd ? sum + v : sum), 0) / count
  return [mean(0), mean(1)]
}

/** One field of zigzag brick between a plain foot and a plain edge. */
function addOuterWall(wall: Facade): void {
  const { length } = wall
  wall.wall(rectangle(0, -0.4, length, UP.roof), [], BRICK)
  addParapet(wall, UP.roof - 0.22, 0.42, EDGE, 0.16)
  if (length < 4) return
  wall.raised([rectangle(0.45, 1, length - 0.45, UP.roof - 1.15)], 0, 0.06, ZIGZAG)
  wall.raised([rectangle(0, 0.78, length, 1)], 0, 0.1, EDGE)
}

/** Arch in arch, each one a little deeper, with carved brick on all of them. */
function addPortal(model: Shaper): void {
  const { wide, step, out, deep } = PORTAL
  const half = wide / 2
  const outline = rectangle(0, -0.4, wide, UP.portal)
  const face = new Facade(model, [-half, out], [half, out])
  const outer: Arch = { middle: half, width: 4.1, foot: 0.45, spring: 6.4, top: 9.5 }
  const second: Arch = { middle: half, width: 3.2, foot: 0.45, spring: 6.2, top: 8.75 }
  const third: Arch = { middle: half, width: 2.5, foot: 0, spring: 6, top: 8 }
  face.wall(outline, [archedOpening(outer, 0.45, PATTERN, null)], BRICK)
  face.edge(outline, -deep, 0, BRICK)
  // Two rings of carved brick lead back to the wall with the door.
  face.sheet([arch(outer), arch(second)], PATTERN, -0.45)
  face.edge(arch(second), -0.9, -0.45, PATTERN, true)
  face.sheet([arch(second), arch({ ...third, foot: 0.45 })], FINE, -0.9)
  face.edge(arch(third), -1.4, -0.9, PATTERN, true)
  face.sheet([arch(third)], FINE, -1.4)
  addArchFrame(face, outer, 0.28, 0.12, PATTERN)
  // Above the door: a small carved panel, and rows of plain brick in the point of the arch.
  face.raised([rectangle(half - 0.65, 4.6, half + 0.65, 5.3)], -1.4, -1.33, PATTERN)
  for (let row = 0; row < 4; row++)
    face.raised(
      [rectangle(half - 1.15, 5.85 + row * 0.32, half + 1.15, 6.05 + row * 0.32)],
      -1.4,
      -1.3,
      EDGE,
    )
  const door: Arch = { middle: half, width: 1.5, foot: 0, spring: 2.4, top: 3.3 }
  face.sheet([arch(door)], WOOD, -1.36)
  addArchFrameAt(face, door, -1.4, -1.28)
  // The corners between the outer arch and the frame are filled with stars.
  const field = [half - 2.45, 6.6, half + 2.45, 6.6, half + 2.45, 10.1, half - 2.45, 10.1]
  face.raised(
    [field, arch({ ...outer, width: 4.66, foot: 6.6, spring: 6.65, top: 9.85 })],
    0,
    0.05,
    PATTERN,
  )
  face.raised([rectangle(0, UP.portal - 0.3, wide, UP.portal)], -deep, 0.12, EDGE)
  const back = new Facade(model, [half, out - deep], [-half, out - deep])
  back.wall(rectangle(0, UP.roof - 0.5, wide, UP.portal), [], BRICK)
  // On both sides a lower and narrower piece of wall with a strip of stars.
  for (const side of [-1, 1]) {
    const at = side * (half + step / 2)
    const [left, right] = [at - step / 2, at + step / 2]
    const low = new Facade(model, [left, out - 0.2], [right, out - 0.2])
    const shape = rectangle(0, -0.4, step, UP.roof + 0.75)
    low.wall(shape, [], BRICK)
    low.edge(shape, -deep, 0, BRICK)
    low.raised([rectangle(step / 2 - 0.16, 0.7, step / 2 + 0.16, UP.roof)], 0, 0.04, FINE)
    // A bench of brick beside the door.
    model.box([side * (half - 0.85), out + 0.15, -0.3], [1.7, 0.7, 0.75], EDGE)
  }
}

/** The frame of the door, which stands at the back of the portal. */
function addArchFrameAt(face: Facade, door: Arch, back: number, front: number): void {
  const outer = arch({ ...door, width: door.width + 0.36, top: door.top + 0.24 })
  face.raised([outer, arch(door)], back, front, EDGE)
}

/** Two floors of pointed arches. One side has the large hall in its middle, which reaches up to the roof. */
function addCourtWall(wall: Facade, hasHall: boolean): void {
  const { length } = wall
  const middle = length / 2
  const reach = hasHall ? HALL.wide / 2 + HALL.frame + 0.25 : 0
  const count = hasHall ? 2 : 3
  const bay = (middle - reach) / count
  const centres = Array.from({ length: count }, (_, i) => (i + 0.5) * bay).flatMap((x) => [
    x,
    length - x,
  ])
  const wide = bay * 0.6
  const lower = centres.map((x): Arch => ({
    ...{ middle: x, width: wide, foot: 0, spring: 2.1, top: 3.5 },
  }))
  const upper = centres.map((x): Arch => ({
    ...{ middle: x, width: wide, foot: UP.floor + 0.35, spring: 6.1, top: 7.2 },
  }))
  const hall: Arch = {
    ...{ middle, width: HALL.wide, foot: 0, spring: HALL.spring, top: HALL.top },
  }
  const openings: Opening[] = [...lower, ...upper].map((shape) =>
    archedOpening(shape, 1.5, EDGE, DARK_ROOM),
  )
  if (hasHall) openings.push(archedOpening(hall, HALL.deep, BRICK, BRICK))
  wall.wall(rectangle(0, -0.3, length, UP.roof), openings, BRICK)
  for (const shape of [...lower, ...upper]) {
    addArchFrame(wall, shape, 0.2, 0.1, EDGE)
    // Carved brick fills the corners above every arch.
    const half = bay / 2 - 0.35
    const { spring, top } = shape
    const field = rectangle(shape.middle - half, spring, shape.middle + half, top + 0.42)
    const cut = arch({
      ...shape,
      width: wide + 0.4,
      foot: spring,
      spring: spring + 0.02,
      top: top + 0.25,
    })
    wall.raised([field, cut], 0, 0.04, PATTERN)
  }
  wall.raised([rectangle(0, UP.floor - 0.1, middle - reach, UP.floor + 0.12)], 0, 0.12, EDGE)
  wall.raised([rectangle(middle + reach, UP.floor - 0.1, length, UP.floor + 0.12)], 0, 0.12, EDGE)
  addParapet(wall, UP.roof - 0.3, 0.5, EDGE, 0.16)
  if (!hasHall) return
  addArchFrame(wall, hall, HALL.frame, 0.2, EDGE)
}

/** The round basin of stone in the middle of the courtyard. */
function addBasin(model: Shaper, [right, front]: readonly [number, number]): void {
  const rings = [
    {
      up: 0.05,
      outline: [
        [0, 2],
        [0.25, 2],
        [0.251, 0.6],
      ],
    },
    {
      up: 0.3,
      outline: [
        [0, 0.5],
        [0.35, 0.55],
        [0.6, 1.45],
        [0.75, 1.6],
        [0.751, 1.4],
      ],
    },
  ] as const
  for (const { up, outline } of rings) model.turned([right, front, up], outline, 28, STONE)
  model.turned(
    [right, front, 0.98],
    [
      [0, 1.42],
      [0.001, 0.01],
    ],
    28,
    polished('#6f9aa0'),
  )
}
