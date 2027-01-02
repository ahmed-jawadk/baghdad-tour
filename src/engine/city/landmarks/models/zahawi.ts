import { ZAHAWI_LETTERS } from '@/content/shop-signs.ts'
import { LATTICES } from '@/engine/city/build/lattices.ts'
import { at } from '@/shared/outline.ts'
import { Facade, facadesOf } from '../kit/facade.ts'
import { arch, rectangle, straightCorner, type Arch } from '../kit/outlines.ts'
import { longest, wallsFacing } from '../kit/hall.ts'
import { addParapet, DARK_GLASS } from '../kit/parts.ts'
import { Shaper } from '../kit/shaper.ts'
import { brick, smooth, type Stuff } from '../kit/stuff.ts'
import { outlineOf, type ModelBuilder } from '../model.ts'

const BRICK = brick('#d9c8a2', 0.3)
const EDGE = brick('#e2d3b0', 0.62)
const WOOD = smooth('#6f4730')
const DARK_WOOD = smooth('#523424')
const SLATS = smooth('#7a5036')
const WARM = smooth('#8a6a44')
const SLAB = smooth('#c8bda3')
const BEAM = smooth('#4a3128')
const IRON = smooth('#2c2523')
const ROOF = smooth('#c2b297')
const STONE = smooth('#8d8c87')
const PLANTER = smooth('#e3ded2')
const LEAVES = smooth('#55702f')
const LIGHT: Stuff = { ...smooth('#ffdca0'), surface: 'glow' }
const RAILING: Stuff = {
  ...smooth('#2c2523'),
  detail: (along, up) => [along, up, LATTICES.indexOf('bars'), 1],
}

/** Read from the photo of 2025. The door, 2.4 m high, gives the scale. */
const UP = {
  ...{ rail: 2.65, panes: 3.05, spring: 3.6, arch: 4.15, band: 5.7 },
  ...{ floor: 6.15, sill: 7.1, head: 8.8, roof: 10 },
} as const
/** Metres that the upper floor stands out over the pavement. */
const OUT = 0.95

/** This model is not turned, so its front looks south. */
const NORTH = [0, -1] as const

type Spot = readonly [right: number, front: number]

/** مقهى الزهاوي: a front of dark wood and round arches, below a brick house with a cut corner. */
export const buildZahawi: ModelBuilder = (site, { main, near, lattice, signs }) => {
  const model = new Shaper(main, site.x, site.y, 0)
  const fine = model.into(near)
  const own = straightCorner(model.localRing(outlineOf(site)))
  const walls = facadesOf(model, own)
  // The cut corner looks north, at the crossing. On its left stands the next house, on its right is the side street.
  const cut = longest(wallsFacing(walls, NORTH))
  const after = walls[(walls.indexOf(cut) + 1) % walls.length]
  if (!after) throw new Error('مقهى الزهاوي has lost its corner on the map')
  const streets = [cut, after]
  for (const wall of streets) addCafeFront(wall, wall.on(fine), wall === after)
  cut.sign(signs, {
    ...{ along: cut.length / 2, up: 4.5, out: 0.1, wide: Math.min(4.6, cut.length - 0.6) },
    ...{ picture: ZAHAWI_LETTERS, board: '#67402c', writing: '#e6cf9c' },
  })
  for (const wall of walls)
    if (!streets.includes(wall)) wall.wall(rectangle(0, -0.4, wall.length, UP.roof), [], BRICK)
  addUpperFloor(model, { lattice: model.into(lattice), fine }, own, { cut, after })
  addTables(fine, after)
  addStands(fine, cut)
  return [{ ring: model.worldRing(own), foot: -0.5, top: UP.roof }]
}

/** Wooden frames with glass from the knee up to the arches, and slats above them. */
function addCafeFront(wall: Facade, fine: Facade, main: boolean): void {
  const { length } = wall
  wall.sheet([rectangle(0, -0.4, length, UP.band)], WARM, -0.28)
  // At the end of the long front a plain wooden door leads to the stairs.
  const end = main ? 1.15 : 0
  const open = length - end
  const count = Math.max(1, Math.round(open / 1.34))
  const pitch = open / count
  const shapes = Array.from({ length: count }, (_, i): Arch => ({
    ...{ middle: (i + 0.5) * pitch, width: pitch - 0.3, foot: UP.panes },
    ...{ spring: UP.spring, top: UP.arch, style: 'round' },
  }))
  const panes = shapes.map(({ middle, width }) =>
    rectangle(middle - width / 2, 0.75, middle + width / 2, UP.rail),
  )
  const outline = rectangle(0, -0.4, length, UP.band)
  wall.wall(
    outline,
    [...shapes.map((shape) => arch(shape)), ...panes].map((shape) => ({
      ...{ shape, deep: 0.12, side: DARK_WOOD, back: DARK_GLASS },
    })),
    WOOD,
  )
  shapes.forEach((shape, i) => {
    const { middle, width } = shape
    addVase(fine, shape)
    fine.box(middle, 0.75, -0.1, [0.07, 0.08, 1.9], WOOD)
    fine.box(middle, 2.02, -0.1, [width, 0.08, 0.07], WOOD)
    fine.box(middle, UP.panes, -0.1, [0.07, 0.08, 0.35], WOOD)
    fine.box(middle, UP.panes + 0.34, -0.1, [width, 0.08, 0.07], WOOD)
    if (i % 2 === 0) addLantern(fine, middle - pitch / 2 + 0.02)
  })
  for (let x = 0.12; x < length; x += 0.24)
    fine.box(x, UP.arch + 0.25, 0, [0.07, 0.035, UP.band - UP.arch - 0.25], SLATS)
  wall.box(length / 2, UP.rail + 0.1, 0, [length, 0.07, 0.16], DARK_WOOD)
  if (!main) return
  wall.box(length - end / 2, -0.2, 0, [0.95, 0.06, 2.75], DARK_WOOD)
  for (const up of [0.2, 1.3])
    for (const side of [-0.22, 0.22])
      fine.box(length - end / 2 + side, up, 0.06, [0.3, 0.03, 0.9], SLATS)
}

/** The curled ornament in every arch, like a vase: two arms that swing outwards on a short foot. */
function addVase(wall: Facade, { middle }: Arch): void {
  const foot = UP.panes + 0.42
  wall.box(middle, foot, -0.08, [0.07, 0.06, 0.18], WOOD)
  for (const side of [-1, 1]) {
    const arm = [
      [0, 0.16],
      [0.13, 0.2],
      [0.24, 0.3],
      [0.24, 0.42],
      [0.15, 0.5],
    ] as const
    arm.slice(1).forEach(([x, y], i) => {
      const [px, py] = arm[i] ?? [0, 0]
      const [dx, dy] = [x - px, y - py]
      const long = Math.hypot(dx, dy)
      const [nx, ny] = [(-dy / long) * 0.03, (dx / long) * 0.03]
      const points = [
        [px - nx, py - ny],
        [x - nx, y - ny],
        [x + nx, y + ny],
        [px + nx, py + ny],
      ] as const
      const ring = points.map(([u, v]) => [middle + side * u, foot + v] as const)
      wall.raised([(side > 0 ? ring : [...ring].reverse()).flat()], -0.08, -0.03, WOOD)
    })
    wall.disc(middle + side * 0.15, foot + 0.48, 0.06, -0.08, -0.02, WOOD)
    wall.disc(middle + side * 0.12, foot + 0.13, 0.05, -0.08, -0.02, WOOD)
  }
}

/** A small iron lamp that burns all day, as in the photo. */
function addLantern(wall: Facade, along: number): void {
  if (along < 0.3) return
  wall.box(along, 2.66, 0, [0.05, 0.22, 0.05], IRON)
  wall.box(along, 2.38, 0.1, [0.16, 0.16, 0.24], LIGHT, true)
  wall.box(along, 2.62, 0.07, [0.22, 0.22, 0.05], IRON, true)
}

interface Streets {
  readonly cut: Facade
  readonly after: Facade
}

const spot = (wall: Facade, along: number, out: number): Spot => {
  const [right, front] = wall.place(along, 0, out)
  return [right, front]
}

/** Where two walls meet after both have moved outwards. */
function meeting(a: Facade, b: Facade): Spot {
  const [p, q] = [a.place(0, 0, OUT), a.place(1, 0, OUT)]
  const [r, s] = [b.place(0, 0, OUT), b.place(1, 0, OUT)]
  const [ux, uy, vx, vy] = [q[0] - p[0], q[1] - p[1], s[0] - r[0], s[1] - r[1]]
  const along = ((r[0] - p[0]) * vy - (r[1] - p[1]) * vx) / (ux * vy - uy * vx)
  return [p[0] + ux * along, p[1] + uy * along]
}

/** It stands out over the side street. On the cut corner it stays back and leaves room for a balcony. */
function addUpperFloor(
  model: Shaper,
  { lattice, fine }: { readonly lattice: Shaper; readonly fine: Shaper },
  own: readonly number[],
  { cut, after }: Streets,
): void {
  const [w1, w2] = [spot(cut, 0, OUT), meeting(cut, after)]
  const [c1, c2] = [spot(cut, 0, 0), spot(cut, cut.length, 0)]
  const [a1, a1out] = [spot(after, after.length, 0), spot(after, after.length, OUT)]
  const front = [c1, c2, w2, a1out, a1]
  // The corners behind stay where the map has them.
  const near = (x: number, y: number): boolean =>
    [a1, c1, c2].some(([p, q]) => Math.hypot(p - x, q - y) < 0.3)
  const rest: number[] = []
  const count = own.length / 2
  const start = Array.from({ length: count }, (_, i) => i).findIndex(
    (i) => Math.hypot(at(own, i * 2) - a1[0], at(own, i * 2 + 1) - a1[1]) < 0.3,
  )
  for (let k = 0; k < count; k++) {
    const [x, y] = [at(own, (start + k) * 2), at(own, (start + k) * 2 + 1)]
    if (!near(x, y)) rest.push(x, y)
  }
  const ring = [...front.flat(), ...rest]
  model.plate([ring], UP.roof - 0.25, ROOF)
  // The walls behind reach up to the roof in one piece.
  facadesOf(model, ring)
    .slice(0, front.length - 1)
    .forEach((wall, i) => addUpperWall(wall, { balcony: i === 0, street: i % 2 === 0 }))
  // The slab below it, with the dark iron beams that carry the brick vaults between them.
  const slab = [...c1, ...w1, ...w2, ...a1out, ...a1, ...c2]
  model.prism([slab], UP.band, UP.floor, SLAB, SLAB)
  model.plate([slab], UP.band, SLAB, true)
  for (const wall of [cut, after]) {
    const beams = Math.round(wall.length / 1.1)
    for (let i = 0; i <= beams; i++)
      wall.on(fine).box((i / beams) * wall.length, UP.band - 0.06, 0, [0.09, OUT, 0.07], BEAM)
  }
  for (const [from, to] of [
    [c1, w1],
    [w1, w2],
  ] as const) {
    const rail = new Facade(lattice, from, to)
    rail.sheet([rectangle(0, UP.floor + 0.05, rail.length, UP.floor + 1)], RAILING, -0.06)
    for (const up of [0.06, 1])
      model.rod([...from, UP.floor + up], [...to, UP.floor + up], 0.035, IRON, 4)
  }
}

function addUpperWall(
  wall: Facade,
  { balcony, street }: { readonly balcony: boolean; readonly street: boolean },
): void {
  const { length } = wall
  const count = street ? Math.max(1, Math.round(length / 2.7)) : 0
  const openings = Array.from({ length: count }, (_, i) => {
    const middle = ((i + 0.5) / count) * length
    // The middle one on the balcony is a door.
    const door = balcony && (count === 1 || i === (count - 1) / 2)
    return rectangle(middle - 0.5, door ? UP.floor + 0.05 : UP.sill, middle + 0.5, UP.head)
  })
  wall.wall(
    rectangle(0, UP.floor - 0.05, length, UP.roof),
    openings.map((shape) => ({ shape, deep: 0.2, side: EDGE, back: DARK_GLASS })),
    BRICK,
  )
  for (const [left = 0, foot = 0, right = 0] of openings) {
    const middle = (left + right) / 2
    for (const x of [-0.45, 0, 0.45])
      wall.box(middle + x, foot, -0.16, [0.07, 0.05, UP.head - foot], BEAM)
    wall.box(middle, UP.head - 0.9, -0.16, [1, 0.05, 0.06], BEAM)
  }
  addParapet(wall, UP.roof - 0.25, 0.7, EDGE, 0.06)
}

/** Small tables and chairs on the pavement of شارع البولويخية, and a white planter between them. */
function addTables(fine: Shaper, wall: Facade): void {
  const spots = [1.5, 3.6, 7.1]
  for (const along of spots) {
    if (along > wall.length - 1.4) continue
    const at = (aside: number, out: number): Spot => spot(wall, along + aside, out)
    const [x, y] = at(0, 1)
    fine.turned([x, y, 0.1], POLE, 6, IRON)
    fine.turned([x, y, 0.82], TOP, 12, DARK_WOOD)
    for (const side of [-0.62, 0.62]) {
      const chair = wall.on(fine)
      chair.box(along + side, 0.5, 0.82, [0.38, 0.38, 0.05], DARK_WOOD, true)
      for (const p of [-0.16, 0.16])
        for (const q of [0.84, 1.15]) chair.box(along + side + p, 0.1, q, [0.04, 0.04, 0.4], IRON)
      const back = along + side + Math.sign(side) * 0.17
      chair.box(back, 0.55, 0.82, [0.04, 0.38, 0.42], DARK_WOOD, true)
    }
  }
  const [x, y] = spot(wall, 5.3, 1)
  fine.turned([x, y, 0.08], POT, 12, PLANTER)
  fine.turned([x, y, 0.95], BUSH, 7, LEAVES)
}

const POLE = [
  [0, 0.2],
  [0.06, 0.05],
  [0.74, 0.05],
] as const
const TOP = [
  [0, 0.05],
  [0.01, 0.36],
  [0.05, 0.36],
  [0.051, 0.01],
] as const
const POT = [
  [0, 0.27],
  [0.9, 0.34],
  [0.91, 0.02],
] as const
const BUSH = [
  [0, 0.16],
  [0.2, 0.36],
  [0.5, 0.3],
  [0.85, 0.06],
] as const

/** Two stands of grey stone beside the door of the corner. */
function addStands(fine: Shaper, wall: Facade): void {
  for (const side of [-1, 1]) {
    const box = wall.on(fine)
    const along = wall.length / 2 + side * 1.15
    box.box(along, 0, 0.25, [0.5, 0.5, 0.75], STONE, true)
    box.box(along, 0.75, 0.2, [0.6, 0.6, 0.08], STONE, true)
    const [x, y] = spot(wall, along, 0.5)
    fine.turned([x, y, 0.83], JAR, 10, STONE)
  }
}

const JAR = [
  [0, 0.14],
  [0.12, 0.22],
  [0.26, 0.24],
  [0.34, 0.16],
  [0.36, 0.02],
] as const
