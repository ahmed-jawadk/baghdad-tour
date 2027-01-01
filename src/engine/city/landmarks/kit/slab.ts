import { Facade } from './facade.ts'
import type { Local, Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

/** Metres from the middle of the model, and above its foot. */
export type SlabPoint = readonly [right: number, up: number]

/** How deep the panel lies in the surface, in metres. */
export const SUNKEN = 0.12

/** A shape on the surface of a slab, `sunk` metres deep. */
interface Inlay {
  readonly points: readonly SlabPoint[]
  readonly stuff: Stuff
  readonly sunk: number
}

export interface Slab {
  readonly stuff: Stuff
  /** Its narrow sides all around. */
  readonly side: Stuff
  /** Its outline, anticlockwise when seen from the front. */
  readonly points: readonly SlabPoint[]
  /** Metres from the front to the back, at a distance from the middle of the model. */
  readonly deep: (right: number) => number
  /** A part of the front and of the back that lies deeper than the rest. */
  readonly panel?: readonly SlabPoint[]
  readonly inlays?: readonly Inlay[]
}

/** An upright piece that looks the same from the front and from the back. It may become thinner towards one end. */
export function addSlab(
  model: Shaper,
  foot: number,
  { stuff, side: narrow, points, deep, panel, inlays = [] }: Slab,
): void {
  const rights = points.map(([right]) => right)
  const [left, right] = [Math.min(...rights), Math.max(...rights)]
  for (const side of [1, -1]) {
    const [from, to] = side > 0 ? [left, right] : [right, left]
    const wall = new Facade(model, [from, (deep(from) / 2) * side], [to, (deep(to) / 2) * side])
    const stretch = wall.length / (right - left)
    // Seen from the back, left and right are swapped, and so is the way around an outline.
    const drawn = (list: readonly SlabPoint[]): number[] =>
      (side > 0 ? list : [...list].reverse()).flatMap(([r, up]) => [
        Math.abs(r - from) * stretch,
        up + foot,
      ])
    wall.sheet([points, ...(panel ? [panel] : [])].map(drawn), stuff, 0)
    if (panel) wall.edge(drawn(panel), -SUNKEN, 0, narrow, true)
    for (const inlay of inlays) wall.sheet([drawn(inlay.points)], inlay.stuff, -inlay.sunk)
  }
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a
    const corner = ([r, up]: SlabPoint, side: number): Local => [r, (deep(r) / 2) * side, up + foot]
    model.face([corner(a, -1), corner(b, -1), corner(b, 1), corner(a, 1)], narrow)
  })
}
