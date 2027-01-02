import type { BoxWriter } from '@/engine/city/build/box-writer.ts'
import type { MeshWriter } from '@/engine/city/build/mesh-writer.ts'
import { at, reversed, turn } from '@/shared/outline.ts'
import type { LandmarkSite } from '@/shared/landmarks.ts'
import type { Skin } from '@/shared/statue.ts'
import type { Coordinates } from '@/shared/tile.ts'
import { Shaper, type Local } from './kit/shaper.ts'
import type { Stuff } from './kit/stuff.ts'

/** Something that the motorcycle and the camera can't pass. The outline is in world metres. */
export interface Solid {
  readonly ring: Coordinates
  readonly foot: number
  readonly top: number
}

/** A work of art that hangs on a wall as a picture, see murals.ts. */
export type MuralName = 'zawraa-left' | 'zawraa-right'

export interface Mural {
  readonly name: MuralName
  /** In world metres, anticlockwise from the lower left. */
  readonly corners: readonly (readonly [east: number, north: number, up: number])[]
}

/** Where a model writes its triangles. */
export interface ModelParts {
  /** Fine sculptures take time, so they are only made for somebody who stands close. */
  readonly fine: boolean
  /** Finished statues from files, by their name. Only those that this place asks for, see statues.ts. */
  readonly statues: Statues
  /** Visible from any distance. */
  readonly main: MeshWriter
  /** Fine parts, only drawn close to the camera. */
  readonly near: MeshWriter
  /** A simple stand-in for the fine parts, only drawn when they are not. */
  readonly far: MeshWriter
  /** Railings that you can look through. See look/lattice.ts. */
  readonly lattice: MeshWriter
  /** Raised ground that the motorcycle can ride on, as pieces of road. See ROAD_STRIDE in ride-data.ts. */
  readonly floors: number[]
  readonly murals: Mural[]
  /** Painted signs with Arabic writing. */
  readonly signs: BoxWriter
}

export type Statues = Readonly<Record<string, Skin>>

export type ModelBuilder = (site: LandmarkSite, parts: ModelParts) => readonly Solid[]

/**
 * Puts a statue from a file in its place: the fine one for people who stand in front of it, and the simple one for
 * everybody else.
 */
export function placeStatue(
  shaper: Shaper,
  { near, far, statues }: ModelParts,
  name: string,
  place: Local,
  stuff: Stuff,
): void {
  const [fine, simple] = [statues[name], statues[`${name}-far`]]
  if (fine) shaper.into(near).sculpture(fine, place, stuff)
  if (simple) shaper.into(far).sculpture(simple, place, stuff)
}

/** The outline that a model stands on, anticlockwise, so that its walls look outwards. */
export function outlineOf({ id, shapes }: LandmarkSite, part = 0): Coordinates {
  const ring = shapes[part]?.[0]
  if (!ring) throw new Error(`${id} has no outline on the map`)
  return withoutSpareCorners(turn(ring) > 0 ? ring : reversed(ring))
}

/** Below this many metres beside a straight line, a point on the map is no corner. */
const STRAIGHT = 0.12

/** People often draw a straight wall in several pieces. A gate or a row of arches needs it in one. */
export function withoutSpareCorners(ring: Coordinates): Coordinates {
  const count = ring.length
  return ring.flatMap((_, i) => {
    if (i % 2) return []
    const [x, y] = [at(ring, i), at(ring, i + 1)]
    const [px, py] = [at(ring, i + count - 2), at(ring, i + count - 1)]
    const [nx, ny] = [at(ring, i + 2), at(ring, i + 3)]
    const away =
      Math.abs((nx - px) * (y - py) - (ny - py) * (x - px)) / (Math.hypot(nx - px, ny - py) || 1)
    return away < STRAIGHT ? [] : [x, y]
  })
}

/** How large an outline is in the directions of a model. */
export interface Extent {
  readonly left: number
  readonly right: number
  readonly back: number
  readonly front: number
  readonly wide: number
  readonly deep: number
}

export function extentOf(ring: Coordinates): Extent {
  const rights = ring.filter((_, i) => i % 2 === 0)
  const fronts = ring.filter((_, i) => i % 2 === 1)
  const [left, right] = [Math.min(...rights), Math.max(...rights)]
  const [back, front] = [Math.min(...fronts), Math.max(...fronts)]
  return { left, right, back, front, wide: right - left, deep: front - back }
}

/** A direction on the map: east and north. */
export type Direction = readonly [east: number, north: number]

/**
 * A shaper in the middle of an outline. Its front looks along one of the walls, whichever is closest to `towards`,
 * so a model always stands exactly parallel to the building on the map.
 */
export function standOn(ring: Coordinates, towards: Direction, mesh: MeshWriter): Shaper {
  let best = { score: -Infinity, turn: 0 }
  const count = ring.length
  for (let i = 0; i < count; i += 2) {
    const [dx, dy] = [at(ring, i + 2) - at(ring, i), at(ring, i + 3) - at(ring, i + 1)]
    const length = Math.hypot(dx, dy)
    for (const side of [1, -1]) {
      const [east, north] = [(dx / length) * side, (dy / length) * side]
      // The front is a quarter turn clockwise from the right-hand side.
      const facing = (north * towards[0] - east * towards[1]) / Math.hypot(...towards)
      if (facing < 0.75) continue
      const score = length * facing
      if (score > best.score) best = { score, turn: Math.atan2(north, east) }
    }
  }
  const straight = new Shaper(mesh, at(ring, 0), at(ring, 1), best.turn)
  const { left, wide, back, deep } = extentOf(straight.localRing(ring))
  const [x, y] = straight.world([left + wide / 2, back + deep / 2, 0])
  return new Shaper(mesh, x, y, best.turn)
}

/** A solid block in the directions of a model. */
export const blockOf = (
  shaper: Shaper,
  [left, back, right, front]: readonly [number, number, number, number],
  foot: number,
  top: number,
): Solid => ({
  ring: shaper.worldRing([left, front, right, front, right, back, left, back]),
  foot,
  top,
})

/** A round solid, for towers and domes. */
export const roundOf = (
  shaper: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
  foot: number,
  top: number,
): Solid => ({
  ring: shaper.worldRing(
    Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 10) * Math.PI * 2
      return [right + Math.cos(angle) * radius, front - Math.sin(angle) * radius]
    }).flat(),
  ),
  foot,
  top,
})
