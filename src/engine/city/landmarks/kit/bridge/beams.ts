import { LATTICES } from '@/engine/city/build/lattices.ts'
import type { Local, Shaper } from '../shaper.ts'
import type { Stuff } from '../stuff.ts'
import type { Track } from './track.ts'

const minus = (a: Local, b: Local): Local => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Local, b: Local): Local => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const unit = ([x, y, z]: Local): Local => {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}
/** A point moved along two directions. */
const moved = (from: Local, a: Local, far: number, b: Local, near: number): Local => [
  from[0] + a[0] * far + b[0] * near,
  from[1] + a[1] * far + b[1] * near,
  from[2] + a[2] * far + b[2] * near,
]

/** Where a steel beam runs, and how it lies. Its depth is measured along `across`. */
export interface Beam {
  readonly from: Local
  readonly to: Local
  readonly across: Local
  readonly deep: number
  readonly thick: number
}

const axesOf = ({ from, to, across }: Beam): { across: Local; side: Local } => {
  const side = unit(cross(minus(to, from), across))
  return { across: unit(cross(side, minus(to, from))), side }
}

/** A beam with four sides. Its ends stay open when they lie inside of another part. */
export function addBeam(track: Track, beam: Beam, stuff: Stuff, closed = false): void {
  const { from, to, deep, thick } = beam
  const { across, side } = axesOf(beam)
  for (const [out, half, along, wide] of [
    [across, deep / 2, side, thick / 2],
    [side, thick / 2, across, deep / 2],
  ] as const)
    for (const way of [-1, 1]) {
      const corner = (end: Local, edge: number): Local =>
        moved(end, out, way * half, along, edge * wide)
      track.face(
        [corner(from, -1), corner(to, -1), corner(to, 1), corner(from, 1)],
        [out[0] * way, out[1] * way, out[2] * way],
        stuff,
      )
    }
  if (!closed) return
  const way = unit(minus(to, from))
  for (const [end, facing] of [
    [from, -1],
    [to, 1],
  ] as const) {
    const corner = (p: number, q: number): Local =>
      moved(end, across, (p * deep) / 2, side, (q * thick) / 2)
    track.face(
      [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)],
      [way[0] * facing, way[1] * facing, way[2] * facing],
      stuff,
    )
  }
}

/** How thick the two edges of a laced beam are. */
const EDGE = 0.09

/** The two edges of a beam that you can look through. */
export function addEdges(track: Track, beam: Beam, stuff: Stuff): void {
  const { from, to, deep } = beam
  const { across } = axesOf(beam)
  for (const way of [-1, 1]) {
    const aside = (way * (deep - EDGE)) / 2
    const shift = (end: Local): Local => moved(end, across, aside, across, 0)
    addBeam(track, { ...beam, from: shift(from), to: shift(to), deep: EDGE }, stuff)
  }
}

/** The thin bar that runs to and fro between both edges. One sheet, and the shader cuts the holes. */
export function addLacing(lattice: Shaper, beam: Beam, stuff: Stuff): void {
  const { from, to, deep } = beam
  const { across, side } = axesOf(beam)
  const long = Math.hypot(...minus(to, from))
  const kind = LATTICES.indexOf('lacing')
  const half = deep / 2 - EDGE
  const corner = (end: Local, along: number, way: number): number =>
    lattice.corner(
      moved(end, across, way * half, across, 0),
      side,
      { ...stuff, detail: () => [along, half * (way + 1), kind, half * 2] },
      along,
      0,
      0,
    )
  const [a, b, c, d] = [
    corner(from, 0, -1),
    corner(to, long, -1),
    corner(to, long, 1),
    corner(from, 0, 1),
  ]
  // Right and front are swapped compared to the map, so the front of a face is the other way round here.
  lattice.triangle(a, c, b)
  lattice.triangle(a, d, c)
}
