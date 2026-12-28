import { reversed, turn } from '@/shared/outline.ts'
import { facadesOf, type Facade, type Opening } from '../kit/facade.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addDome, addParapet, archedOpening, DARK_ROOM } from '../kit/parts.ts'
import { brick, carved, smooth } from '../kit/stuff.ts'
import { outlineOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#cbb17f', 0.4)
const EDGE = brick('#d7bf8f', 0.68)
const PATTERN = carved('#c4a873', 0.62)
const WOOD = smooth('#6d4529')
const ROOF = smooth('#c0b093')

/** Read from a photo of the courtyard, whose width (28 m on the map) gives the scale. */
const UP = { floor: 6, roof: 10.8, gate: 13.4 } as const
const BAY = 3.35
const HALL = 8.6

/** المدرسة المستنصرية: two floors of arches around a courtyard, and carved brick everywhere. */
export const buildMustansiriya: ModelBuilder = (site, { main, near }) => {
  const outside = outlineOf(site)
  const court = site.shapes[0]?.[1]
  // The gate looks at the market, to the north-east.
  const model = standOn(outside, [0.7, 0.75], main)
  const own = model.localRing(outside)
  const yard = court ? model.localRing(court) : null
  model.plate(yard ? [own, yard] : [own], UP.roof - 0.7, ROOF)
  for (const wall of facadesOf(model, own)) addOuterWall(wall)
  if (yard) {
    // Seen from the courtyard, its walls run the other way round.
    // Front points down on the paper of a model, so a positive turn runs clockwise when seen from above.
    const inside = turn(yard) > 0 ? yard : reversed(yard)
    for (const wall of facadesOf(model, inside)) addCourtWall(wall)
  }
  for (const { x, y, radius } of site.rounds) {
    const [right, front] = model.local(x, y)
    addDome(model.into(near), [right, front, UP.roof - 0.75], {
      ...{ radius, high: radius * 0.85, stuff: EDGE, sides: 12, finial: 0 },
    })
  }
  return [
    { ring: outside, foot: -0.5, top: UP.roof },
    ...(court ? [{ ring: court, foot: -0.5, top: UP.roof }] : []),
  ]
}

/** From outside the school is closed: tall brick walls, and one great gate that stands a little forward. */
function addOuterWall(wall: Facade): void {
  const { length } = wall
  const gate = length > 10 && length < 12
  const top = gate ? UP.gate : UP.roof
  const openings: Opening[] = []
  if (gate) {
    const middle = length / 2
    const outer: Arch = { middle, width: 5.6, foot: -0.3, spring: 7.4, top: 10.8 }
    openings.push(archedOpening(outer, 1, PATTERN, PATTERN))
    addArchFrame(wall, outer, 0.5, 0.16, PATTERN)
    const inner: Arch = { middle, width: 3.2, foot: -0.3, spring: 5.4, top: 7.8 }
    wall.raised([arch(inner)], -1, -0.86, BRICK)
    wall.sheet([arch({ middle, width: 1.9, foot: -0.3, spring: 2.9, top: 3.7 })], WOOD, -0.82)
    for (let up = 4.1; up < 7; up += 0.62)
      wall.sheet([rectangle(middle - 1.1, up, middle + 1.1, up + 0.42)], PATTERN, -0.83)
    wall.raised([rectangle(0.3, 11.5, length - 0.3, 12.6)], 0, 0.1, PATTERN)
  }
  wall.wall(rectangle(0, -0.4, length, top), openings, BRICK)
  addParapet(wall, top - 0.35, 0.5, EDGE)
  if (gate || length < 8) return
  // Flat strips of brick give the long walls a rhythm.
  const strips = Math.round(length / 6)
  for (let i = 0; i <= strips; i++)
    wall.box((i * length) / strips, 0, 0, [0.7, 0.18, UP.roof - 0.4], EDGE)
}

/** A hall in the middle, open to the courtyard, and rooms in two floors on both sides of it. */
function addCourtWall(wall: Facade): void {
  const { length } = wall
  if (length < 12) return
  const middle = length / 2
  const hall: Arch = { middle, width: HALL - 2.2, foot: -0.3, spring: 6.2, top: 9.9 }
  const side = middle - HALL / 2
  const count = Math.max(1, Math.round(side / BAY))
  const wide = side / count
  const centres = [
    ...Array.from({ length: count }, (_, i) => (i + 0.5) * wide),
    ...Array.from({ length: count }, (_, i) => middle + HALL / 2 + (i + 0.5) * wide),
  ]
  const upper = centres.map((x): Arch => ({
    ...{ middle: x, width: wide * 0.5, foot: UP.floor + 0.45, spring: 8.3, top: 9.35 },
  }))
  const doors = centres.map((x): Arch => ({
    ...{ middle: x, width: wide * 0.32, foot: -0.3, spring: 1.75, top: 2.35 },
  }))
  wall.wall(
    rectangle(0, -0.4, length, UP.roof),
    [
      archedOpening(hall, 4.6, BRICK, PATTERN),
      ...upper.map((shape) => archedOpening(shape, 0.9, EDGE, DARK_ROOM)),
      ...doors.map((shape) => archedOpening(shape, 0.5, EDGE, DARK_ROOM)),
    ],
    BRICK,
  )
  for (const shape of upper) addArchFrame(wall, shape, 0.28, 0.12, EDGE)
  for (const x of centres) {
    // Below, every door stands in a blind arch that is filled with carved brick.
    const niche: Arch = { middle: x, width: wide * 0.62, foot: 2.75, spring: 3.9, top: 5.1 }
    wall.raised([arch(niche)], 0, 0.03, PATTERN)
    addArchFrame(wall, niche, 0.24, 0.12, EDGE)
    wall.raised([rectangle(x - wide * 0.36, 9.75, x + wide * 0.36, 10.3)], 0, 0.05, PATTERN)
  }
  for (let i = 0; i <= count; i++)
    for (const x of [i * wide, middle + HALL / 2 + i * wide])
      wall.box(x, 0, 0, [0.42, 0.2, UP.roof - 0.2], EDGE)
  wall.raised([rectangle(0, UP.floor - 0.2, side, UP.floor + 0.1)], 0, 0.17, EDGE)
  wall.raised([rectangle(length - side, UP.floor - 0.2, length, UP.floor + 0.1)], 0, 0.17, EDGE)
  addParapet(wall, UP.roof - 0.25, 0.4, EDGE)
  // The front of the hall rises above the roof.
  const [low, high] = [middle - HALL / 2, middle + HALL / 2]
  wall.raised([rectangle(low, -0.3, high, UP.roof + 1.4), arch(hall)], 0, 0.3, BRICK)
  wall.raised(
    [rectangle(low + 0.55, 6.4, high - 0.55, UP.roof + 0.8), arch(hall)],
    0.2,
    0.34,
    PATTERN,
  )
  addArchFrame(wall, hall, 0.32, 0.46, EDGE)
}
