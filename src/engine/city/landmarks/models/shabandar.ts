import { SHABANDAR_SIGN } from '@/content/shop-signs.ts'
import type { Ring } from '@/engine/city/build/lathe.ts'
import { at, inset } from '@/shared/outline.ts'
import { facadesOf, type Facade } from '../kit/facade.ts'
import { rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addParapet, archedOpening, DARK_GLASS, DARK_ROOM } from '../kit/parts.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { brick, smooth } from '../kit/stuff.ts'
import { outlineOf, type ModelBuilder } from '../model.ts'

const BRICK = brick('#c9ad7e', 0.3)
const EDGE = brick('#d3b98d', 0.62)
const BEAD = smooth('#b98a62')
const WOOD = smooth('#7b3a24')
const FRAME = smooth('#8a452b')
const POST = smooth('#6b3b2a')
const SLAB = smooth('#c6b28d')
const SOFFIT = brick('#c2a77c', 0.5)
const ROOF = smooth('#c2b297')
const TEAL = smooth('#4fa39a')
const SHUTTER = smooth('#3f9c92')
const LAMP = smooth('#2c2a2b')

const UP = { veranda: 4.5, ceiling: 8, roof: 8.35 } as const
/** Metres that the veranda stands out over the street. */
const OUT = 1.6

/** مقهى الشابندر: the door at the round corner, and a wooden veranda along both streets. Built from a photo. */
export const buildShabandar: ModelBuilder = (site, { main, near, signs }) => {
  const model = new Shaper(main, site.x, site.y, 0)
  // On the map the corner has two short walls. The door needs one.
  const own = straightCorner(model.localRing(outlineOf(site)))
  model.plate([own], UP.roof - 0.3, ROOF)
  const outer = inset(own, OUT)
  facadesOf(model, own).forEach((wall, i) => {
    // Two streets and the corner between them lie in the south.
    const street = wall.place(0, 0, 1)[1] - wall.place(0, 0, 0)[1] > 0.2
    const corner = street && wall.length < 6
    if (!street) {
      wall.wall(rectangle(0, -0.4, wall.length, UP.roof), [], BRICK)
      addParapet(wall, UP.roof - 0.2, 0.7, EDGE)
      return
    }
    addGroundFloor(wall, corner)
    addUpperFloor(wall)
    addVeranda(model, model.into(near), own, outer, i * 2)
    if (!corner) return
    const door = doorOf(wall)
    addBeads(model.into(near), wall, door)
    wall.sign(signs, {
      ...{ along: door.middle, up: 3.02, out: 0.1, wide: 2.15 },
      ...{ picture: SHABANDAR_SIGN, board: '#4fa68f', writing: '#1f2420' },
    })
    addLamp(model.into(near), wall, door.middle)
  })
  return [{ ring: model.worldRing(own), foot: -0.5, top: UP.roof }]
}

/** Leaves out the point in the middle of the corner, between its two short walls. */
function straightCorner(ring: readonly number[]): number[] {
  const count = ring.length
  const long = (i: number): number =>
    Math.hypot(at(ring, i + 2) - at(ring, i), at(ring, i + 3) - at(ring, i + 1))
  for (let i = 0; i < count; i += 2)
    if (long(i) < 4 && long(i + 2) < 4) {
      const middle = (i + 2) % count
      return ring.filter((_, k) => k !== middle && k !== middle + 1)
    }
  return [...ring]
}

const doorOf = ({ length }: Facade): Arch => ({
  ...{ middle: length / 2, width: 2.9, foot: -0.3, spring: 3.75, top: 4.05, style: 'segment' },
})

function addGroundFloor(wall: Facade, corner: boolean): void {
  const { length } = wall
  const bays = corner ? 1 : Math.round(length / 3.7)
  const shapes = corner
    ? [doorOf(wall)]
    : Array.from({ length: bays }, (_, i): Arch => ({
        ...{ middle: ((i + 0.5) * length) / bays, width: 2.3, foot: -0.3 },
        ...{ spring: 3.5, top: 3.95, style: 'segment' },
      }))
  wall.wall(
    rectangle(0, -0.4, length, UP.veranda),
    shapes.map((shape) => archedOpening(shape, 0.42, EDGE, DARK_ROOM)),
    BRICK,
  )
  shapes.forEach((shape, i) => {
    addArchFrame(wall, shape, 0.16, 0.06, EDGE)
    // The last bays of every street are closed with green shutters.
    const closed = !corner && (i === 0 || i === bays - 1)
    if (closed) {
      wall.box(shape.middle, -0.3, -0.36, [shape.width, 0.1, 3], SHUTTER)
      for (let k = -2; k <= 2; k++)
        wall.box(shape.middle + k * 0.45, -0.3, -0.26, [0.05, 0.04, 3], TEAL)
    } else addDoors(wall, shape)
    addPanes(wall, shape)
  })
}

/** Folding doors of red-brown wood, one of them open. */
function addDoors(wall: Facade, { middle, width, foot }: Arch): void {
  const half = width / 2
  const leaf = width * 0.27
  for (const side of [-1, 1]) {
    const x = middle + side * (half - leaf / 2 - 0.1)
    wall.box(x, foot, -0.36, [leaf, 0.07, 2.9], WOOD)
    for (const up of [0.25, 1.05]) wall.box(x, up, -0.29, [leaf * 0.64, 0.03, 0.6], FRAME)
    wall.box(x, 1.8, -0.29, [leaf * 0.7, 0.03, 0.6], DARK_GLASS)
    wall.box(middle + side * (half - 0.07), foot, -0.38, [0.14, 0.36, 3.95], FRAME)
  }
}

/** A row of small panes above the doors. */
function addPanes(wall: Facade, { middle, width }: Arch): void {
  wall.box(middle, 2.62, -0.38, [width, 0.32, 0.2], FRAME)
  const count = Math.round(width / 0.34)
  for (let i = 1; i < count; i++)
    wall.box(middle - width / 2 + (i * width) / count, 2.8, -0.3, [0.04, 0.05, 1.05], FRAME)
  for (const up of [3.12, 3.5]) wall.box(middle, up, -0.3, [width, 0.05, 0.04], FRAME)
}

function addUpperFloor(wall: Facade): void {
  const { length } = wall
  const bays = Math.max(1, Math.round(length / 2.9))
  const doors = Array.from({ length: bays }, (_, i) => {
    const middle = ((i + 0.5) * length) / bays
    return rectangle(middle - 0.55, UP.veranda + 0.1, middle + 0.55, UP.veranda + 2.35)
  })
  wall.wall(
    rectangle(0, UP.veranda, length, UP.roof),
    doors.map((shape) => ({ shape, deep: 0.25, side: EDGE, back: DARK_GLASS })),
    BRICK,
  )
  for (let i = 0; i < bays; i++) {
    const middle = ((i + 0.5) * length) / bays
    for (const x of [-0.5, 0, 0.5])
      wall.box(middle + x, UP.veranda + 0.1, -0.2, [0.09, 0.06, 2.25], WOOD)
    // Two small openings above every door let the hot air out.
    for (const x of [-0.3, 0.3])
      wall.sheet([rectangle(middle + x - 0.17, 7.15, middle + x + 0.17, 7.45)], DARK_ROOM, 0.02)
  }
}

/** Floor, posts, rail and roof of the veranda along one wall. `i` is the start of the wall in both outlines. */
function addVeranda(
  model: Shaper,
  near: Shaper,
  inner: readonly number[],
  outer: readonly number[],
  i: number,
): void {
  const [a, b] = [
    [at(inner, i), at(inner, i + 1)],
    [at(inner, i + 2), at(inner, i + 3)],
  ] as [[number, number], [number, number]]
  const [c, d] = [
    [at(outer, i), at(outer, i + 1)],
    [at(outer, i + 2), at(outer, i + 3)],
  ] as [[number, number], [number, number]]
  const corner = ([right, front]: readonly [number, number], up: number): Local => [
    right,
    front,
    up,
  ]
  for (const [low, high, below] of [
    [UP.veranda - 0.26, UP.veranda, SLAB],
    [UP.ceiling, UP.roof, SOFFIT],
  ] as const) {
    model.face([corner(c, low), corner(d, low), corner(d, high), corner(c, high)], SLAB)
    model.face([corner(c, high), corner(d, high), corner(b, high), corner(a, high)], SLAB)
    model.face([corner(a, low), corner(b, low), corner(d, low), corner(c, low)], below)
  }
  const [edge] = facadesOf(model, [...c, ...d, ...b, ...a])
  const [fine] = facadesOf(near, [...c, ...d, ...b, ...a])
  if (!edge || !fine) return
  const { length } = edge
  const posts = Math.max(1, Math.round(length / 2.1))
  const step = length / posts
  const floor = UP.veranda
  for (let k = 0; k <= posts; k++) {
    edge.box(k * step, floor, -0.2, [0.12, 0.12, UP.ceiling - floor], POST)
    // Wooden arms at the head of every post.
    for (const side of [-1, 1])
      if (k + side >= 0 && k + side <= posts)
        fine.box(k * step + side * 0.28, UP.ceiling - 0.2, -0.2, [0.5, 0.1, 0.12], POST)
    if (k === posts) continue
    const from = k * step
    edge.box(from + step / 2, floor + 0.95, -0.19, [step, 0.1, 0.09], POST)
    fine.box(from + step / 2, floor + 0.12, -0.18, [step, 0.08, 0.07], POST)
    for (const [low, high] of [
      [0.15, 0.95],
      [0.95, 0.15],
    ] as const)
      near.rod(
        edge.place(from, floor + low, -0.14),
        edge.place(from + step, floor + high, -0.14),
        0.032,
        POST,
        4,
      )
  }
  // The teal railing on the roof.
  for (const up of [0.95, 0.12])
    edge.box(length / 2, UP.roof + up, -0.16, [length, 0.05, 0.05], TEAL)
  const bars = Math.round(length / 0.22)
  for (let k = 0; k <= bars; k++)
    fine.box((k * length) / bars, UP.roof + 0.1, -0.15, [0.03, 0.03, 0.88], TEAL)
}

/** The stone frame around the door looks like a string of beads. */
function addBeads(shaper: Shaper, wall: Facade, { middle, width }: Arch): void {
  const bead: readonly Ring[] = [
    [0, 0.06],
    [0.05, 0.1],
    [0.12, 0.15],
    [0.2, 0.16],
    [0.28, 0.13],
    [0.33, 0.07],
  ]
  for (const side of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const [right, front] = wall.place(middle + side * (width / 2 + 0.26), 0, 0.05)
      shaper.turned([right, front, 0.6 + i * 0.34], bead, 8, BEAD)
    }
}

function addLamp(shaper: Shaper, wall: Facade, along: number): void {
  const [right, front] = wall.place(along, 0, 0.75)
  shaper.rod([right, front, UP.veranda - 0.26], [right, front, 3.95], 0.02, LAMP)
  shaper.turned(
    [right, front, 3.6],
    [
      [0, 0.03],
      [0.08, 0.1],
      [0.28, 0.15],
      [0.38, 0.05],
    ],
    8,
    LAMP,
  )
}
