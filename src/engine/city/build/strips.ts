import type { Corner, Detail, MeshWriter, Rgb, Surface } from './mesh-writer.ts'
import { beside, type RibbonStop } from './ribbon.ts'

const NOTHING: Detail = [0, 0, 0, 0]
/** The details of a surface without a pattern, for all four corners. */
export const FLAT = [NOTHING, NOTHING, NOTHING, NOTHING] as const

/** A wall along a road, `side` metres left of its middle. It is seen from the outside, or from the road when `inward`. */
export function addSide(
  mesh: MeshWriter,
  stops: readonly RibbonStop[],
  side: number,
  levels: (stop: RibbonStop) => readonly [low: number, high: number],
  colour: Rgb,
  inward = false,
  surface: Surface = 'concrete',
): void {
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i] as RibbonStop, stops[i + 1] as RibbonStop]
    const [aLow, aHigh] = levels(a)
    const [bLow, bHigh] = levels(b)
    if (aHigh - aLow < 0.02 && bHigh - bLow < 0.02) continue
    const [ax, ay] = beside(a, side)
    const [bx, by] = beside(b, side)
    const length = Math.hypot(bx - ax, by - ay) || 1
    // Seen from the right-hand side of the direction of travel the wall runs from a to b.
    const right = side < 0 !== inward
    const normal: Corner = right
      ? [(by - ay) / length, (ax - bx) / length, 0]
      : [(ay - by) / length, (bx - ax) / length, 0]
    const from: readonly [Corner, Corner] = [
      [ax, ay, aLow],
      [ax, ay, aHigh],
    ]
    const to: readonly [Corner, Corner] = [
      [bx, by, bLow],
      [bx, by, bHigh],
    ]
    const corners = right
      ? ([from[0], to[0], to[1], from[1]] as const)
      : ([to[0], from[0], from[1], to[1]] as const)
    mesh.quad(corners, normal, colour, surface, FLAT)
  }
}

/** A flat strip between two distances from the middle, seen from above or from below. */
export function addPlate(
  mesh: MeshWriter,
  stops: readonly RibbonStop[],
  left: number,
  right: number,
  height: (stop: RibbonStop) => number,
  colour: Rgb,
  facing: 1 | -1,
): void {
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i] as RibbonStop, stops[i + 1] as RibbonStop]
    const al: Corner = [...beside(a, left), height(a)]
    const ar: Corner = [...beside(a, right), height(a)]
    const bl: Corner = [...beside(b, left), height(b)]
    const br: Corner = [...beside(b, right), height(b)]
    mesh.quad(
      facing === 1 ? [ar, br, bl, al] : [al, bl, br, ar],
      [0, 0, facing],
      colour,
      'concrete',
      FLAT,
    )
  }
}
