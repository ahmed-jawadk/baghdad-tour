import { Facade } from '../kit/facade.ts'
import { arch } from '../kit/outlines.ts'
import { addArchFrame, archedOpening, DARK_ROOM } from '../kit/parts.ts'
import type { Local, Shaper } from '../kit/shaper.ts'
import { brick, dial, smooth, type Stuff } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#cfae7c', 0.2)
const EDGE = brick('#d8ba8b', 0.6)
const WOOD = smooth('#8a5230')
const IRON = smooth('#2b2927')

/** Heights read from photos and scaled to about 23 m, the height that UN Iraq gives. */
const UP = { plinth: 3.9, corbel: 14.3, clock: 15.7, belfry: 19.6, roof: 22 } as const
/** Half widths of the shaft at its foot and head, of the clock room and of the bell room above it. */
const HALF = { foot: 2.75, head: 2.05, clock: 2.2, belfry: 1.6 } as const

/** The clock that woke the soldiers of the Ottoman barracks. */
export const buildQishlaClock: ModelBuilder = (site, { main }) => {
  const ring = outlineOf(site)
  // The side with the door looks at the garden.
  const model = standOn(ring, [1, 0.8], main)
  const { wide, deep } = extentOf(model.localRing(ring))
  const base = Math.min(wide, deep)
  addPlinth(model, base)
  addShaft(model)
  addClockRoom(model)
  addBelfry(model)
  addVane(model)
  const half = base / 2
  return [
    blockOf(model, [-half, -half, half, half], -0.5, UP.plinth),
    blockOf(model, [-HALF.foot, -HALF.foot, HALF.foot, HALF.foot], UP.plinth, UP.roof),
  ]
}

/** Four equal sides of a square tower, each as its own wall. */
function sidesOf(model: Shaper, half: number): Facade[] {
  return [0, 1, 2, 3].map((i) => {
    const side = model.at(0, 0, (i * Math.PI) / 2)
    return new Facade(side, [-half, half], [half, half])
  })
}

function addPlinth(model: Shaper, base: number): void {
  const { plinth } = UP
  const half = base / 2 - 0.35
  model.box([0, 0, -0.4], [base, base, 0.95], EDGE)
  sidesOf(model, half).forEach((side, i) => {
    const { length } = side
    const middle = length / 2
    const door = {
      middle,
      width: 1.7,
      foot: 0.5,
      spring: 2.6,
      top: 2.95,
      style: 'segment',
    } as const
    const outline = [0, 0.4, length, 0.4, length - 0.35, plinth, 0.35, plinth]
    side.wall(outline, i === 0 ? [archedOpening(door, 0.35, EDGE, WOOD)] : [], BRICK)
    if (i === 0) {
      addArchFrame(side, door, 0.28, 0.12, EDGE)
      // The small brick gable above the door.
      side.raised([[middle - 1.5, 3.2, middle + 1.5, 3.2, middle, 3.75]], 0, 0.14, EDGE)
    } else
      side.raised(
        [
          [middle - 1.5, 0.9, middle + 1.5, 0.9, middle + 1.5, 3.1, middle - 1.5, 3.1],
          [middle - 1.2, 1.2, middle + 1.2, 1.2, middle + 1.2, 2.8, middle - 1.2, 2.8],
        ],
        -0.05,
        0.09,
        EDGE,
      )
  })
  // Three steps lead over to the narrower shaft.
  for (const [i, reach] of [0.2, 0, -0.35].entries())
    model.box([0, 0, plinth + i * 0.26], [base - 0.4 + reach, base - 0.4 + reach, 0.27], EDGE)
}

/** Every side becomes narrower towards the top. */
function addShaft(model: Shaper): void {
  const [low, high] = [UP.plinth + 0.7, UP.corbel]
  const { foot, head } = HALF
  model.box([0, 0, low], [foot * 2, foot * 2, high - low], BRICK, {
    top: [head / foot, head / foot],
  })
  const at = (up: number): number => foot + ((head - foot) * (up - low)) / (high - low)
  for (let i = 0; i < 4; i++) {
    const side = model.at(0, 0, (i * Math.PI) / 2)
    // Raised brick frames divide every side into tall panels.
    const strip = (x0: number, z0: number, x1: number, z1: number, stuff: Stuff): void => {
      const corner = (x: number, z: number, out: number): Local => [x * at(z), at(z) + out, z]
      const face = [
        corner(x0, z0, 0.07),
        corner(x1, z0, 0.07),
        corner(x1, z1, 0.07),
        corner(x0, z1, 0.07),
      ]
      side.face(face, stuff, high)
      const back = [corner(x0, z0, 0), corner(x1, z0, 0), corner(x1, z1, 0), corner(x0, z1, 0)]
      face.forEach((c, k) => {
        const next = (k + 1) % 4
        side.face([back[k], back[next], face[next], c] as Local[], stuff)
      })
    }
    strip(-1, low, -0.72, high, EDGE)
    strip(0.72, low, 1, high, EDGE)
    for (const z of [low + 0.05, low + 4.6, high - 0.7]) strip(-0.72, z, 0.72, z + 0.42, EDGE)
    for (const z of [low + 1.9, low + 3.3, low + 6.2, low + 7.7])
      for (const x of [-0.12, 0.12]) slit(side, x * at(z), at(z) + 0.02, z)
  }
}

/** The narrow slits that bring light to the stairs inside. */
const slit = (side: Shaper, right: number, front: number, up: number): void =>
  side.box([right, front, up], [0.14, 0.06, 0.4], DARK_ROOM)

function addClockRoom(model: Shaper): void {
  const { corbel, clock, belfry } = UP
  const reach = HALF.head + 0.72
  // Brick arms carry the wider room.
  for (let i = 0; i < 4; i++) {
    const side = model.at(0, 0, (i * Math.PI) / 2)
    for (let k = 0; k < 6; k++) {
      const x = -reach + 0.28 + (k * (reach * 2 - 0.56)) / 5
      side.box([x, HALF.head + 0.32, corbel - 0.62], [0.34, 0.75, 0.36], EDGE)
      side.box([x, HALF.head + 0.18, corbel - 0.98], [0.34, 0.42, 0.36], EDGE)
    }
  }
  model.box([0, 0, corbel - 0.26], [reach * 2, reach * 2, 0.34], EDGE, { floor: true })
  // A steep little roof goes back to the walls of the clock room.
  model.box([0, 0, corbel + 0.08], [reach * 2, reach * 2, clock - corbel - 0.08], BRICK, {
    top: [HALF.clock / reach, HALF.clock / reach],
  })
  for (const side of sidesOf(model, HALF.clock)) {
    const middle = side.length / 2
    side.wall([0, clock, side.length, clock, side.length, belfry, 0, belfry], [], BRICK)
    const up = (clock + belfry) / 2 - 0.05
    side.disc(middle, up, 1.36, 0, 0.12, EDGE)
    side.disc(middle, up, 1.2, 0, 0.16, dial(middle, up, 1.2))
  }
  model.box([0, 0, belfry - 0.14], [HALF.clock * 2 + 0.5, HALF.clock * 2 + 0.5, 0.36], EDGE, {
    floor: true,
  })
}

function addBelfry(model: Shaper): void {
  const { belfry, roof } = UP
  const { belfry: half } = HALF
  for (const side of sidesOf(model, half)) {
    const shape = {
      ...{ middle: side.length / 2, width: 1.05, foot: belfry + 0.6 },
      ...{ spring: belfry + 1.45, top: belfry + 1.95, style: 'round' as const },
    }
    side.wall(
      [0, belfry, side.length, belfry, side.length, roof, 0, roof],
      [{ shape: arch(shape), deep: 0.4, side: EDGE, back: WOOD }],
      BRICK,
    )
    addArchFrame(side, shape, 0.16, 0.08, EDGE)
  }
  model.box([0, 0, roof - 0.05], [half * 2 + 0.4, half * 2 + 0.4, 0.26], EDGE, { floor: true })
  model.box([0, 0, roof + 0.2], [half * 2 + 0.1, half * 2 + 0.1, 0.9], BRICK, { top: [0.32, 0.32] })
}

/** The weather vane, with the four directions below it. */
function addVane(model: Shaper): void {
  const foot = UP.roof + 1.05
  model.rod([0, 0, foot], [0, 0, foot + 1.9], 0.05, IRON)
  // It points to the wind from the north-west, the شمال of an Iraqi summer.
  const vane = model.at(0, 0, -model.turn + (Math.PI * 3) / 4)
  vane.rod([-0.85, 0, foot + 1.6], [0.85, 0, foot + 1.6], 0.035, IRON)
  vane.face(
    [
      [-0.95, 0.02, foot + 1.35],
      [-0.45, 0.02, foot + 1.6],
      [-0.95, 0.02, foot + 1.85],
    ],
    IRON,
  )
  vane.face(
    [
      [-0.95, 0, foot + 1.85],
      [-0.45, 0, foot + 1.6],
      [-0.95, 0, foot + 1.35],
    ],
    IRON,
  )
  const compass = model.at(0, 0, -model.turn)
  compass.rod([-0.6, 0, foot + 0.95], [0.6, 0, foot + 0.95], 0.028, IRON)
  compass.rod([0, -0.6, foot + 0.95], [0, 0.6, foot + 0.95], 0.028, IRON)
}
