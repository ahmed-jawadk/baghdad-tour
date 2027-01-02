import { at } from '@/shared/outline.ts'

/** Flat shapes for walls and openings: a list of points, metres to the right and up, anticlockwise. */
export type Outline = readonly number[]

/** Points on a smooth curve that starts at `a`, ends at `d` and is pulled towards `b` and `c`. */
function curve(
  [ax, ay]: readonly [number, number],
  [bx, by]: readonly [number, number],
  [cx, cy]: readonly [number, number],
  [dx, dy]: readonly [number, number],
  steps: number,
): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const s = 1 - t
    const [p, q, r, u] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]
    return [p * ax + q * bx + r * cx + u * dx, p * ay + q * by + r * cy + u * dy]
  })
}

export type ArchStyle = 'pointed' | 'round' | 'segment'

export interface Arch {
  /** The middle of the opening along the wall. */
  readonly middle: number
  readonly width: number
  readonly foot: number
  /** Height where the straight sides end and the arch begins, and height of its highest point. */
  readonly spring: number
  readonly top: number
  readonly style?: ArchStyle
  readonly steps?: number
}

/** How strongly the two halves of an arch are pulled outwards. The pointed one is the arch of Abbasid Baghdad. */
const PULL: Readonly<Record<ArchStyle, readonly [number, number, number, number]>> = {
  pointed: [1, 0.6, 0.56, 0.87],
  round: [1, 0.5523, 0.5523, 1],
  segment: [0.9, 0.55, 0.5, 1],
}

export function arch({
  middle,
  width,
  foot,
  spring,
  top,
  style = 'pointed',
  steps = 6,
}: Arch): number[] {
  const half = width / 2
  const rise = top - spring
  const [bx, by, cx, cy] = PULL[style]
  const right = curve([half, 0], [half * bx, rise * by], [half * cx, rise * cy], [0, rise], steps)
  const left = right
    .slice(0, -1)
    .reverse()
    .map(([x, y]): [number, number] => [-x, y])
  return [
    ...[middle - half, foot, middle + half, foot],
    ...[...right, ...left].flatMap(([x, y]) => [middle + x, spring + y]),
  ]
}

export const rectangle = (left: number, foot: number, right: number, top: number): number[] => [
  ...[left, foot, right, foot],
  ...[right, top, left, top],
]

/** Height above the foot and radius of a dome, from its widest ring to its tip. */
export function domeRings(
  radius: number,
  height: number,
  { belly = 1.04, shoulder = 0.62, steps = 12 } = {},
): [height: number, radius: number][] {
  return curve(
    [radius, 0],
    [radius * belly, height * 0.5],
    [radius * shoulder, height * 0.93],
    [0, height],
    steps,
  ).map(([r, up]) => [up, Math.max(r, 0)])
}

/** People often draw a cut corner as two short walls. This leaves out the point between them, for a door in the middle. */
export function straightCorner(ring: readonly number[]): number[] {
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
