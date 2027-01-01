/** Old walls of brick: low ones around a cemetery, and high ones with teeth around a city. */
import { at } from '@/shared/outline.ts'
import type { Solid } from '../model.ts'
import { Facade } from './facade.ts'
import { DARK_ROOM } from './parts.ts'
import type { Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

/** Metres of one tooth on a wall, and from its middle to the next one. */
export const TEETH = { wide: 1.02, high: 0.95, thick: 0.42, every: 1.66 } as const

/** A row of square teeth along the edge of a wall, each with a thin slit to look through. `up` is where they stand. */
export function addTeeth(wall: Facade, near: Facade, up: number, stuff: Stuff, edge: Stuff): void {
  const { wide, high, thick, every } = TEETH
  const count = Math.max(1, Math.round(wall.length / every))
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) / count) * wall.length
    wall.box(along, up, -thick, [wide, thick, high], stuff, true)
    near.box(along, up + high, -thick - 0.03, [wide + 0.06, thick + 0.06, 0.1], edge, true)
    for (const out of [0.015, -thick - 0.015])
      slit(near, along, up + 0.28, out, [0.13, 0.42], out < 0)
  }
}

/** A dark slit in a wall. `back` is for the other side of a thin wall. */
export function slit(
  wall: Facade,
  along: number,
  up: number,
  out: number,
  [wide, high]: readonly [number, number],
  back = false,
): void {
  wall.box(along, up, back ? out : out - 0.02, [wide, 0.03, high], DARK_ROOM, back)
}

/** Slits at the same distance along a wall. */
export function addSlits(
  wall: Facade,
  up: number,
  every: number,
  size: readonly [number, number],
): void {
  const count = Math.max(1, Math.round(wall.length / every))
  for (let i = 0; i < count; i++) slit(wall, ((i + 0.5) / count) * wall.length, up, 0.015, size)
}

export interface LowWall {
  /** Its middle, as a line in the directions of the model. */
  readonly line: readonly number[]
  readonly high: number
  readonly thick: number
  readonly stuff: Stuff
  readonly edge: Stuff
}

/** A wall without openings along any line. Its pieces overlap in the corners. */
export function addLowWall(
  shaper: Shaper,
  { line, high, thick, stuff, edge }: LowWall,
): readonly Solid[] {
  const solids: Solid[] = []
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [ax, ay, bx, by] = [at(line, i), at(line, i + 1), at(line, i + 2), at(line, i + 3)]
    const length = Math.hypot(bx - ax, by - ay)
    if (length < 0.1) continue
    const [ux, uy] = [((bx - ax) / length) * (thick / 2), ((by - ay) / length) * (thick / 2)]
    // Seen from above, anticlockwise on the map. Front points down there.
    const ring = [
      ...[ax - ux - uy, ay - uy + ux, bx + ux - uy, by + uy + ux],
      ...[bx + ux + uy, by + uy - ux, ax - ux + uy, ay - uy - ux],
    ]
    shaper.prism([ring], -0.3, high - 0.1, stuff)
    const cap = new Facade(shaper, [ring[0] ?? 0, ring[1] ?? 0], [ring[2] ?? 0, ring[3] ?? 0])
    cap.box(cap.length / 2, high - 0.1, -thick - 0.05, [cap.length + 0.1, thick + 0.1, 0.1], edge)
    solids.push({ ring: shaper.worldRing(ring), foot: -0.5, top: high })
  }
  return solids
}
