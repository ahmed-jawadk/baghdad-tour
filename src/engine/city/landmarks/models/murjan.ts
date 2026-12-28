import { Facade, facadesOf } from '../kit/facade.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addParapet, archedOpening, DARK_ROOM } from '../kit/parts.ts'
import type { Local, Shaper } from '../kit/shaper.ts'
import { brick, carved, smooth } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#c6ab7d', 0.35)
const EDGE = brick('#d3bb8f', 0.65)
const PATTERN = carved('#c2a877', 0.6)
const GREEN = smooth('#6d7a34')
const ROOF = smooth('#bba989')

const UP = { wall: 9.4, tip: 14.6 } as const
/** The hall is covered by great brick arches. Between them, windows look out to both sides. */
const VAULT = { bays: 8, side: 3.4 } as const

/** خان مرجان: an inn for merchants with the boldest brick roof of old Baghdad. */
export const buildMurjan: ModelBuilder = (site, { main }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [0.8, -0.6], main)
  const own = model.localRing(ring)
  const { left, right, back, front, wide } = extentOf(own)
  model.plate([own], UP.wall - 0.7, ROOF)
  for (const wall of facadesOf(model, own)) addWall(wall, wall.length > wide * 0.8)
  addVault(model, { left: left + 2, right: right - 2, half: (front - back) / 2 - VAULT.side })
  return [
    { ring, foot: -0.5, top: UP.wall },
    blockOf(model, [left + 2, back + VAULT.side, right - 2, front - VAULT.side], UP.wall, UP.tip),
  ]
}

function addWall(wall: Facade, long: boolean): void {
  const middle = wall.length / 2
  const gate: Arch = { middle, width: 3.5, foot: -0.3, spring: 5.2, top: 7.4 }
  const windows = Array.from({ length: Math.floor(wall.length / 3.6) }, (_, i): Arch => ({
    ...{ middle: (i + 0.5) * (wall.length / Math.floor(wall.length / 3.6)), width: 0.85 },
    ...{ foot: 5.9, spring: 7, top: 7.45, style: 'segment' },
  })).filter((shape) => !long || Math.abs(shape.middle - middle) > 3.4)
  wall.wall(
    rectangle(0, -0.4, wall.length, UP.wall),
    [
      ...(long ? [archedOpening(gate, 0.9, EDGE, BRICK)] : []),
      ...windows.map((shape) => archedOpening(shape, 0.35, EDGE, DARK_ROOM)),
    ],
    BRICK,
  )
  addParapet(wall, UP.wall - 0.4, 0.55, EDGE)
  if (!long) return
  // Two pointed arches inside each other, the inner one above a green door.
  addArchFrame(wall, gate, 0.45, 0.16, PATTERN)
  const door: Arch = { middle, width: 1.9, foot: -0.3, spring: 3.1, top: 4.1 }
  wall.sheet([arch(door)], PATTERN, -0.85)
  addInner(wall, door)
  wall.sheet([rectangle(middle - 0.85, -0.3, middle + 0.85, 2.9)], GREEN, -0.78)
  wall.sheet([rectangle(middle - 1.3, 4.6, middle + 1.3, 5.2)], PATTERN, -0.84)
  wall.sheet([rectangle(middle - 0.35, 5.5, middle + 0.35, 6.4)], DARK_ROOM, -0.84)
}

const addInner = (wall: Facade, door: Arch): void =>
  wall.raised(
    [arch({ ...door, width: door.width + 0.6, top: door.top + 0.4 }), arch(door)],
    -0.9,
    -0.72,
    EDGE,
  )

/** Half of the pointed cross-section of the roof, from its foot to its tip: metres from the middle, and up. */
function section(half: number, low: number, high: number): [number, number][] {
  const points = arch({ middle: 0, width: half * 2, foot: low, spring: low, top: high, steps: 7 })
  const pairs = Array.from({ length: points.length / 2 }, (_, i): [number, number] => [
    points[i * 2] ?? 0,
    points[i * 2 + 1] ?? 0,
  ])
  // The outline begins with the two corners of the foot, and then goes from the right side over the tip to the left.
  return pairs.slice(2)
}

function addVault(
  model: Shaper,
  { left, right, half }: { left: number; right: number; half: number },
): void {
  const { wall, tip } = UP
  const low = wall - 0.7
  const bay = (right - left) / VAULT.bays
  const strip = (x0: number, x1: number, points: readonly [number, number][]): void => {
    points.slice(1).forEach(([front, up], i) => {
      const [f, u] = points[i] ?? [0, 0]
      model.face(
        [
          [x0, f, u],
          [x1, f, u],
          [x1, front, up],
          [x0, front, up],
        ],
        BRICK,
        tip,
      )
    })
  }
  const cap = (
    x: number,
    points: readonly [number, number][],
    side: 1 | -1,
    stuff = PATTERN,
  ): void => {
    const face = points.map(([front, up]): Local => [x, front, up])
    model.face(side > 0 ? face : [...face].reverse(), stuff, tip)
  }
  for (let i = 0; i < VAULT.bays; i++) {
    const [x0, x1] = [left + i * bay, left + (i + 1) * bay]
    const rib = section(half + 0.35, low, tip)
    const lower = section(half, low, tip - 0.9)
    // A broad arch, and between two of them a lower roof with a hood on both sides.
    strip(x0, x0 + bay * 0.36, rib)
    cap(x0, rib, -1)
    cap(x0 + bay * 0.36, rib, 1)
    strip(x0 + bay * 0.36, x1, lower)
    const middle = x0 + bay * 0.68
    for (const side of [1, -1] as const)
      addHood(model.at(middle, 0, side > 0 ? 0 : Math.PI), half, bay)
  }
  const last = section(half + 0.35, low, tip)
  strip(right - 0.1, right + bay * 0.3, last)
  cap(right - 0.1, last, -1)
  cap(right + bay * 0.3, last, 1)
}

/** A small half-round roof with a window, standing on the slope of the vault. */
function addHood(model: Shaper, half: number, bay: number): void {
  const [wide, low, high, out] = [bay * 0.56, UP.wall - 0.7, UP.wall + 2.7, half - 0.5]
  const face = new Facade(model, [-wide / 2, out], [wide / 2, out])
  const shape: Arch = {
    ...{
      middle: wide / 2,
      width: wide,
      foot: low,
      spring: high - wide / 2,
      top: high,
      style: 'round',
    },
  }
  const window: Arch = {
    ...{
      middle: wide / 2,
      width: wide * 0.5,
      foot: high - 1.9,
      spring: high - 1.1,
      top: high - 0.5,
    },
  }
  face.wall(arch(shape), [archedOpening(window, 0.4, EDGE, DARK_ROOM)], BRICK)
  face.edge(arch(shape), -half * 0.62, 0, BRICK)
}
