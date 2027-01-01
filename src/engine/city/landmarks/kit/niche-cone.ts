import type { Local, Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

/** One row of niches in a cone, from the bottom up. */
export interface NicheRow {
  readonly high: number
  /** Metres from the middle of the cone to the front of a niche. */
  readonly radius: number
  /** How many niches go around it. */
  readonly around: number
  /** The number of pointed tips that stand out at the top of this row. */
  readonly tips?: number
}

export interface NicheCone {
  readonly rows: readonly NicheRow[]
  readonly stuff: Stuff
  /** How round a niche is, as a share of its width: 0 is flat brickwork, 0.5 is half of a pipe. */
  readonly round: number
  /** How much lower the head of a niche is at its sides than in its middle, as a share of the row. */
  readonly arched: number
  /** What the small light holes at the head of every niche look like. Without it there are none. */
  readonly holes?: Stuff
}

/** Columns across half a niche, and steps over its head. */
const HALF = 3
const HEAD = 3
/** A row begins below the heads of the row under it, so that it fills the gaps between them. */
const OVERLAP = 0.45
/** The head of a niche begins this far below its top, as a share of the row. */
const SHOULDER = 0.16

/**
 * The cone of niches (القبة المخروطية المقرنصة) on old tombs of Baghdad. From outside, every niche is a round shell, and
 * every row is moved half a niche sideways. Returns the height where the cone ends.
 */
export function addNicheCone(
  shaper: Shaper,
  near: Shaper,
  [right, front, up]: Local,
  { rows, stuff, round, arched, holes }: NicheCone,
): number {
  let foot = up
  rows.forEach((row, index) => {
    const { high, radius, around, tips = 0 } = row
    const inner = (rows[index + 1]?.radius ?? radius * 0.7) * 0.9
    const below = index > 0 ? (rows[index - 1]?.high ?? 0) * OVERLAP : 0
    for (let i = 0; i < around; i++) {
      const turn = ((i + (index % 2) / 2) / around) * Math.PI * 2
      const shell = { foot: foot - below, base: foot, high, radius, inner, around, round, arched }
      addShell(shaper.at(right, front, turn), shell, stuff, turn * radius)
      if (holes) addHole(near.at(right, front, turn), radius, foot + high * 0.9, holes)
    }
    for (let i = 0; i < tips; i++) {
      const turn = ((i + 0.5) / tips) * Math.PI * 2
      addTip(shaper.at(right, front, turn), radius, foot + high, stuff)
    }
    foot += high
  })
  return foot
}

interface Shell extends Omit<NicheRow, 'tips'> {
  /** Where the shell begins, and where its row begins. */
  readonly foot: number
  readonly base: number
  /** Metres from the middle where its head ends, below the row above. */
  readonly inner: number
  readonly round: number
  readonly arched: number
}

/** One niche, seen from outside: an upright round front, and a head that bends inwards. */
function addShell(
  cell: Shaper,
  { foot, base, high, radius, inner, around, round, arched }: Shell,
  stuff: Stuff,
  start: number,
): void {
  const half = Math.PI / around
  const deep = 2 * radius * Math.tan(half) * round
  /** `u` runs from −1 to 1 across the niche, `v` from 0 at its foot over 1 at its shoulder to 2 at its end. */
  const place = (u: number, v: number): Local => {
    const bow = Math.sqrt(Math.max(0, 1 - u * u * 0.98))
    const face = radius - deep * (1 - bow)
    const shoulder = base + high * (1 - SHOULDER - arched * (1 - bow))
    const bend = Math.max(0, v - 1) * (Math.PI / 2)
    const reach = v <= 1 ? face : inner + (face - inner) * Math.cos(bend)
    const rise =
      v <= 1 ? foot + (shoulder - foot) * v : shoulder + (base + high - shoulder) * Math.sin(bend)
    return [Math.sin(u * half) * reach, Math.cos(u * half) * reach, rise]
  }
  const levels = [0, 1, ...Array.from({ length: HEAD }, (_, i) => 1 + (i + 1) / HEAD)]
  const columns = Array.from({ length: HALF * 2 + 1 }, (_, i) => {
    const s = i / HALF - 1
    // More columns near the sides, where the front bends most.
    return Math.sin((s * Math.PI) / 2)
  })
  const placed = levels.map((v) =>
    columns.map((u) => {
      const normal = facing(place, u, v)
      const at = place(u, v)
      return cell.corner(at, normal, stuff, start + u * half * radius, at[2], base + high)
    }),
  )
  for (let v = 1; v < levels.length; v++)
    for (let u = 1; u < columns.length; u++) {
      const [a, b] = [placed[v - 1]?.[u - 1] ?? 0, placed[v - 1]?.[u] ?? 0]
      const [c, d] = [placed[v]?.[u] ?? 0, placed[v]?.[u - 1] ?? 0]
      cell.triangle(a, b, c)
      cell.triangle(a, c, d)
    }
}

/** Where a surface looks: across the two directions in which it runs. Measured just inside of its edges. */
function facing(place: (u: number, v: number) => Local, u: number, v: number): Local {
  const step = 0.02
  const [u0, u1] = [Math.max(-1, u - step), Math.min(1, u + step)]
  // The front stays upright until its shoulder, and the last ring of the head is flat.
  const [v0, v1] = v < 1 ? [0, 1] : [Math.max(1, v - step), Math.min(2, v + step)]
  const [a, b, c, d] = [place(u0, v), place(u1, v), place(u, v0), place(u, v1)]
  const [ax, ay, az] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const [bx, by, bz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]
  // Right and front are swapped compared to the map, so the product is the other way round.
  const [x, y, z] = [by * az - bz * ay, bz * ax - bx * az, bx * ay - by * ax]
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

/** A light hole: a dark spot that leans back with the head of its niche. */
function addHole(cell: Shaper, radius: number, up: number, stuff: Stuff): void {
  const [wide, high] = [0.075, 0.07]
  const front = radius + 0.02
  cell.face(
    [
      [-wide, front, up - high],
      [wide, front, up - high],
      [wide * 0.7, front - 0.1, up + high],
      [-wide * 0.7, front - 0.1, up + high],
    ],
    stuff,
  )
}

/** A pointed tip, like the corner of a roof that is bent upwards. */
function addTip(cell: Shaper, radius: number, up: number, stuff: Stuff): void {
  const [wide, out, high] = [0.2, 0.27, 0.5]
  const point: Local = [0, radius + out, up + 0.05]
  const [left, right, back]: [Local, Local, Local] = [
    [-wide, radius - 0.12, up - 0.05],
    [wide, radius - 0.12, up - 0.05],
    [0, radius - 0.05, up - high],
  ]
  cell.face([left, point, right], stuff)
  cell.face([back, right, point], stuff)
  cell.face([back, point, left], stuff)
}
