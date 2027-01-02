/** Plain brick halls with a flat roof, as most old mosques have them. */
import { at } from '@/shared/outline.ts'
import { facadesOf, type Facade, type Opening } from './facade.ts'
import { rectangle } from './outlines.ts'
import { addParapet } from './parts.ts'
import type { Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

export interface Hall {
  readonly foot?: number
  readonly high: number
  readonly wall: Stuff
  readonly edge: Stuff
  readonly roof: Stuff
  /** Doors, windows and niches that are cut into a wall. */
  readonly openings?: (wall: Facade) => readonly Opening[]
}

/** Returns its walls, so that a model can go on with its own ornaments. */
export function addHall(
  model: Shaper,
  ring: readonly number[],
  { foot = -0.4, high, wall: stuff, edge, roof, openings = () => [] }: Hall,
): Facade[] {
  model.plate([ring], high, roof)
  const walls = facadesOf(model, ring)
  for (const wall of walls) {
    wall.wall(rectangle(0, foot, wall.length, high), openings(wall), stuff)
    addParapet(wall, high - 0.15, 0.35, edge, 0.07)
  }
  return walls
}

/** The outline of a rectangle in the directions of a model, for `addHall` and `prism`. */
export const block = (left: number, back: number, right: number, front: number): number[] => [
  ...[left, front, right, front],
  ...[right, back, left, back],
]

/** Turns the outline of a courtyard, so that its walls look into the yard. */
export function facingInwards(ring: readonly number[]): readonly number[] {
  const points = Array.from({ length: ring.length / 2 }, (_, i) => ring.slice(i * 2, i * 2 + 2))
  // Right and front are a mirror image of the map, so the sign is the other way round here.
  const area = points.reduce((sum, [x = 0, y = 0], i) => {
    const [nx = 0, ny = 0] = points[(i + 1) % points.length] ?? []
    return sum + x * ny - nx * y
  }, 0)
  return area > 0 ? ring : points.reverse().flat()
}

/** The walls that look the way of the model, or to its `side`, from left to right when you stand before them. */
export function wallsFacing(
  walls: readonly Facade[],
  [right, front]: readonly [number, number] = [0, 1],
): Facade[] {
  const facing = (wall: Facade): number => {
    const [from, to] = [wall.place(0, 0, 0), wall.place(0, 0, 1)]
    return (to[0] - from[0]) * right + (to[1] - from[1]) * front
  }
  const order = (wall: Facade): number => {
    const [x, y] = wall.place(wall.length / 2, 0, 0)
    return x * front - y * right
  }
  return walls.filter((wall) => facing(wall) > 0.85).sort((a, b) => order(a) - order(b))
}

/** The longest one. */
export function longest(walls: readonly Facade[]): Facade {
  const [first] = [...walls].sort((a, b) => b.length - a.length)
  if (!first) throw new Error('This outline has no wall on that side')
  return first
}

/** Flat stones with two steps on each side, in a row on the edge of a wall: the crown of an old mosque. */
export function addStepped(
  wall: Facade,
  up: number,
  [wide, high]: readonly [number, number],
  stuff: Stuff,
  out = 0,
): void {
  const back = wall.behind(0.16 - out)
  const count = Math.max(1, Math.round(wall.length / (wide * 1.15)))
  for (let i = 0; i < count; i++) {
    const middle = ((i + 0.5) / count) * wall.length
    const shape = [1, 0.66, 0.33].flatMap((part, step) => [
      ...[middle + (wide / 2) * part, up + (high / 3) * step],
      ...[middle + (wide / 2) * part, up + (high / 3) * (step + 1)],
    ])
    const left = Array.from({ length: 6 }, (_, k) => 5 - k).flatMap((k) => [
      2 * middle - at(shape, k * 2),
      at(shape, k * 2 + 1),
    ])
    const outline = [...shape, ...left]
    wall.raised([outline], out - 0.16, out, stuff)
    // From the air you see its back too.
    back.sheet([mirrored(outline, wall.length)], stuff, 0)
  }
}

/** The same shape seen from the other side of a wall. Its points turn around, so that its front stays its front. */
export const mirrored = (outline: readonly number[], length: number): number[] =>
  Array.from({ length: outline.length / 2 }, (_, k) => outline.length / 2 - 1 - k).flatMap((k) => [
    length - at(outline, k * 2),
    at(outline, k * 2 + 1),
  ])

/** A rope of stone around an arch, as on the gate of جامع السراي. `line` are points along and up on the wall. */
export function addRope(
  wall: Facade,
  shaper: Shaper,
  line: readonly number[],
  radius: number,
  out: number,
  stuff: Stuff,
): void {
  const pace = radius * 1.5
  let rest = 0
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [ax, ay, bx, by] = [at(line, i), at(line, i + 1), at(line, i + 2), at(line, i + 3)]
    const long = Math.hypot(bx - ax, by - ay)
    if (long < 1e-6) continue
    const [ux, uy] = [(bx - ax) / long, (by - ay) / long]
    for (; rest < long; rest += pace) {
      const [x, y] = [ax + ux * rest, ay + uy * rest]
      // Every strand runs across the arch and a little along it.
      const [sx, sy] = [(-uy + ux * 0.6) * radius, (ux + uy * 0.6) * radius]
      shaper.rod(
        wall.place(x - sx, y - sy, out),
        wall.place(x + sx, y + sy, out),
        radius * 0.8,
        stuff,
        6,
      )
    }
    rest -= long
  }
}
