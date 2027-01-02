import { LATTICES } from '@/engine/city/build/lattices.ts'
import { at, inset, turn } from '@/shared/outline.ts'
import { Facade } from '../../kit/facade.ts'
import { EDGE, IRON } from '../../kit/old-brick.ts'
import { arch, rectangle, type Arch } from '../../kit/outlines.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { smooth, type Stuff } from '../../kit/stuff.ts'
import { extentOf, roundOf, type Solid } from '../../model.ts'
import { MARBLE, PALE_STONE, STONE_EDGE, YELLOW_BRICK } from './sizes.ts'

const FLOOR = smooth('#e9e8e3')
const DARK_LINE = smooth('#8b8d8c')
const CLOTH = smooth('#c2beb4')
const WHITE = smooth('#eceae2')
const bars = (hex: string): Stuff => ({
  ...smooth(hex),
  detail: (along, up) => [along, up, LATTICES.indexOf('bars'), 1],
})
const BALUSTERS = bars('#efece3')
const IRON_BARS = bars('#2f2b28')

export interface Meshes {
  readonly model: Shaper
  readonly near: Shaper
  readonly lattice: Shaper
}

/** White marble with one dark line around it. Higher than all ground on the map, so that nothing shows through. */
export function addFloor(model: Shaper, court: readonly number[]): void {
  model.plate([court], 0.2, FLOOR)
  // `inset` moves to the left of every edge, and seen from a model the corners can run either way.
  const inwards = turn(court) > 0 ? 1 : -1
  const line = [inset(court, 2.2 * inwards), inset(court, 2.7 * inwards)]
  model.plate(line, 0.24, DARK_LINE)
}

/** Five large white umbrellas, folded open like flowers, in front of the prayer hall. */
export function addUmbrellas(
  { model, near }: Meshes,
  outlines: readonly (readonly number[])[],
): Solid[] {
  return outlines.map((outline) => {
    const { left, right, back, front, wide } = extentOf(outline)
    const [x, y] = [(left + right) / 2, (back + front) / 2]
    // Its outline on the map is a turned square, so this is the distance from the middle to a corner.
    const reach = wide / 2
    const four = { facets: true, from: cornerOf(outline, [x, y]) } as const
    model.box([x, y, 0], [0.75, 0.75, 1.9], MARBLE)
    const cloth = [
      [0, 0.22],
      [0.9, 0.34],
      [1.7, 1.1],
      [2.3, reach * 0.55],
      [2.75, reach],
    ] as const
    model.turned([x, y, 1.9], cloth, 4, CLOTH, four)
    const inside = [
      [2.77, reach],
      [2.33, reach * 0.55],
      [1.75, 1.1],
      [1.74, 0.05],
    ] as const
    model.turned([x, y, 1.9], inside, 4, WHITE, four)
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2
      const end = [x + Math.cos(angle) * 1.5, y + Math.sin(angle) * 1.5, 4.05] as const
      near.rod([x, y, 5.5], end, 0.05, WHITE, 4)
    }
    return roundOf(model, [x, y], 0.5, -0.5, 3)
  })
}

/** The angle of its first corner. */
const cornerOf = (outline: readonly number[], [x, y]: readonly [number, number]): number =>
  Math.atan2(-(at(outline, 1) - y), at(outline, 0) - x)

/** A low white railing of marble keeps the people who pray apart from those who walk. */
export function addBalustrade(
  { model, lattice }: Meshes,
  from: readonly [number, number],
  to: readonly [number, number],
): void {
  const line = new Facade(model, from, to)
  const { length } = line
  const posts = Math.max(1, Math.round(length / 4))
  for (let i = 0; i <= posts; i++)
    line.box((i / posts) * length, 0.1, -0.12, [0.26, 0.26, 1.15], WHITE, true)
  line.box(length / 2, 0.95, -0.07, [length, 0.16, 0.12], WHITE, true)
  line.box(length / 2, 0.1, -0.07, [length, 0.16, 0.14], WHITE, true)
  const open = new Facade(lattice, from, to)
  open.sheet([rectangle(0, 0.2, length, 0.95)], BALUSTERS, 0)
}

/** A thin wall where the map leaves a gap between two buildings, so that nobody rides into the courtyard. */
export function addClosure(
  { model }: Meshes,
  from: readonly [number, number],
  to: readonly [number, number],
): Solid {
  const wall = new Facade(model, from, to)
  const { length } = wall
  wall.box(length / 2, -0.4, -0.25, [length, 0.5, 5.4], PALE_STONE, true)
  wall.box(length / 2, 5, -0.35, [length, 0.7, 0.25], STONE_EDGE, true)
  const shape: Arch = { middle: length / 2, width: 3.2, foot: 0, spring: 2.6, top: 4 }
  for (const side of [wall, wall.behind(0)]) side.sheet([arch(shape)], IRON, 0.28)
  return { ring: model.worldRing(around(wall, 0.25)), foot: -0.5, top: 5 }
}

const around = (wall: Facade, half: number): number[] =>
  [
    wall.place(0, 0, half),
    wall.place(wall.length, 0, half),
    wall.place(wall.length, 0, -half),
    wall.place(0, 0, -half),
  ].flatMap(([right, front]) => [right, front])

/** Metres, read from the photo of 2026: a wall, and iron between brick posts on top of it. */
const FENCE = { base: 1.15, top: 3.3, every: 5, post: 0.62 } as const

/** The fence along شارع الكفاح. Every field of iron has the shape of a pointed arch. */
export function addFence({ model, near, lattice }: Meshes, line: readonly number[]): Solid[] {
  const solids: Solid[] = []
  const { base, top, every, post } = FENCE
  for (let i = 0; i + 3 < line.length; i += 2) {
    const ends = [
      [at(line, i), at(line, i + 1)],
      [at(line, i + 2), at(line, i + 3)],
    ] as const
    const wall = new Facade(model, ...ends)
    const { length } = wall
    if (length < 0.6) continue
    const open = new Facade(lattice, ...ends)
    wall.box(length / 2, -0.4, -0.2, [length, 0.4, base + 0.4], STONE_EDGE, true)
    wall.box(length / 2, base, -0.26, [length, 0.52, 0.12], EDGE, true)
    const fields = Math.max(1, Math.round(length / every))
    const wide = length / fields
    for (let k = 0; k <= fields; k++) {
      wall.box(k * wide, -0.4, -post / 2, [post, post, top + 0.5], YELLOW_BRICK, true)
      wall.box(k * wide, top + 0.1, -post / 2 - 0.08, [post + 0.16, post + 0.16, 0.16], EDGE, true)
    }
    open.sheet([rectangle(0, base + 0.1, length, top - 0.35)], IRON_BARS, 0)
    wall.box(length / 2, top - 0.4, -0.03, [length, 0.06, 0.06], IRON, true)
    for (let k = 0; k < fields; k++) {
      const shape: Arch = {
        ...{ middle: (k + 0.5) * wide, width: wide * 0.62, foot: base + 0.12 },
        ...{ spring: base + 1.1, top: top + 0.05 },
      }
      const inner: Arch = { ...shape, width: shape.width - 0.24, top: shape.top - 0.16 }
      const fine = wall.on(near)
      fine.raised([arch(shape), arch(inner)], 0, 0.06, IRON)
      fine.behind(0).raised([arch(shape), arch(inner)], 0, 0.06, IRON)
    }
    solids.push({ ring: model.worldRing(around(wall, 0.3)), foot: -0.5, top })
  }
  return solids
}

/** Black iron lamps stand in a row along the street. */
export function addStreetLamp(near: Shaper, [x, y]: readonly [number, number]): void {
  const post = [
    [0, 0.18],
    [0.5, 0.16],
    [0.6, 0.07],
    [2.7, 0.06],
  ] as const
  near.turned([x, y, -0.1], post, 6, IRON)
  const glass = [
    [0, 0.1],
    [0.1, 0.16],
    [0.55, 0.22],
  ] as const
  near.turned([x, y, 2.6], glass, 6, LAMP, { facets: true })
  const hood = [
    [0, 0.28],
    [0.2, 0.12],
    [0.42, 0.01],
  ] as const
  near.turned([x, y, 3.15], hood, 6, IRON, { facets: true })
}

const LAMP: Stuff = { ...smooth('#f5dfae'), surface: 'glow' }
