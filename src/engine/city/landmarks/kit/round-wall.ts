/** A round wall with real windows: the tower of عمارة عبود, and the corner of عمارة مرجان. */
import type { Local, Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

/** From one angle to another, in radians. Angles grow from left to right when you look at the wall from outside. */
export type Gap = readonly [from: number, to: number]

/** One floor of windows. */
export interface WindowRow {
  readonly sill: number
  readonly head: number
  /** From left to right, and all inside the wall. */
  readonly gaps: readonly Gap[]
}

export interface RoundWall {
  readonly radius: number
  readonly foot: number
  readonly top: number
  readonly from: number
  readonly sweep: number
  /** From the lowest to the highest. */
  readonly rows: readonly WindowRow[]
  /** Metres from the wall back to the glass. */
  readonly deep: number
  readonly stuff: Stuff
  readonly glass: Stuff
}

/** One flat piece covers this angle. Fewer pieces would show their edges. */
const PACE = 0.14

export function addRoundWall(
  model: Shaper,
  [right, front]: readonly [number, number],
  { radius, foot, top, from, sweep, rows, deep, stuff, glass }: RoundWall,
): void {
  const end = from + sweep
  const piece = (low: number, high: number, [a, b]: Gap, wide: number, own: Stuff): void => {
    if (high - low < 0.01 || b - a < 0.001) return
    const outline = [
      [0, wide],
      [high - low, wide],
    ] as const
    const sides = Math.max(1, Math.ceil((b - a) / PACE))
    model.turned([right, front, low], outline, sides, own, { from: a, sweep: b - a })
  }
  let low = foot
  for (const { sill, head, gaps } of rows) {
    piece(low, sill, [from, end], radius, stuff)
    let angle = from
    for (const gap of gaps) {
      piece(sill, head, [angle, gap[0]], radius, stuff)
      piece(sill, head, gap, radius - deep, glass)
      addReveal(model, [right, front], gap, { sill, head, radius, deep, stuff })
      angle = gap[1]
    }
    piece(sill, head, [angle, end], radius, stuff)
    low = head
  }
  piece(low, top, [from, end], radius, stuff)
}

/** The four narrow sides of an opening. */
function addReveal(
  model: Shaper,
  [right, front]: readonly [number, number],
  [a, b]: Gap,
  {
    sill,
    head,
    radius,
    deep,
    stuff,
  }: { sill: number; head: number; radius: number; deep: number; stuff: Stuff },
): void {
  const at = (angle: number, up: number, inside = false): Local => {
    const reach = radius - (inside ? deep : 0)
    return [right + Math.cos(angle) * reach, front - Math.sin(angle) * reach, up]
  }
  model.face([at(a, sill, true), at(a, sill), at(a, head), at(a, head, true)], stuff)
  model.face([at(b, sill), at(b, sill, true), at(b, head, true), at(b, head)], stuff)
  const steps = Math.max(1, Math.ceil((b - a) / PACE))
  for (let i = 0; i < steps; i++) {
    const [p, q] = [a + ((b - a) * i) / steps, a + ((b - a) * (i + 1)) / steps]
    model.face([at(p, sill), at(q, sill), at(q, sill, true), at(p, sill, true)], stuff)
    model.face([at(p, head, true), at(q, head, true), at(q, head), at(p, head)], stuff)
  }
}
