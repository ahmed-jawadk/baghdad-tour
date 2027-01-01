import type { Local, Shaper } from '../shaper.ts'
import type { Stuff } from '../stuff.ts'
import { addBeam, addEdges, addLacing, type Beam } from './beams.ts'
import type { Track } from './track.ts'

/** One steel frame of the cage. All of them are divided into fields of the same length. */
export interface Truss {
  /** Metres along the bridge where it begins. */
  readonly start: number
  /** Metres from the lower edge to the upper one, at every upright and at both ends. */
  readonly tops: readonly number[]
  /** The field in the middle has a cross instead of one slanted bar. */
  readonly crossed: boolean
  /** The uprights that stand on a pier, counted from its start. */
  readonly onPiers: readonly number[]
}

export interface Cage {
  readonly trusses: readonly Truss[]
  /** Metres of one field. */
  readonly field: number
  /** Metres from the middle of the road to the middle of the steel on both sides. */
  readonly aside: number
  readonly steel: Stuff
  /** Plates at the joints. */
  readonly plate: Stuff
  readonly lacing: Stuff
}

/** Where the parts of the cage go. */
export interface CageParts {
  readonly main: Track
  /** The open beams above the road from close by, and a simple version of them for further away. */
  readonly near: Track
  readonly far: Track
  readonly lattice: Shaper
}

/** Metres. The middle of the lower edge lies this much below the road. */
const LOW = -0.05
const CHORD = { top: 0.5, low: 0.6, thick: 0.5 } as const
const END_POST = { deep: 0.55, thick: 0.42 } as const
const UPRIGHT = { deep: 0.48, thick: 0.3, onPier: 0.46 } as const
const SLANTED = { deep: 0.4, thick: 0.26 } as const
const ABOVE = { deep: 0.34, thick: 0.16 } as const
const BRACE = { deep: 0.26, thick: 0.12 } as const
/** The frame between two uprights hangs this far below the top. Buses with two decks are 4.2 m high. */
const HANGS = { low: 1.35, high: 2.1, knee: 3.9 } as const
/** An upright this high gets the frame with slanted corners. */
const HIGH = 7.5
const PLATE = { half: 0.6, high: 0.45, out: 0.26 } as const

const ASIDE: Local = [0, 1, 0]
const UP: Local = [0, 0, 1]

/** Places inside of one truss: its uprights, and how far up and aside. */
type Node = (upright: number, aside: number, up: number) => Local

export function addCage(parts: CageParts, cage: Cage): void {
  for (const truss of cage.trusses) {
    const node: Node = (upright, aside, up) =>
      parts.main.place(truss.start + upright * cage.field, aside, up + LOW)
    for (const side of [-1, 1]) addSide(parts, cage, truss, node, side * cage.aside)
    addRoof(parts, cage, truss, node)
  }
}

/** The two edges, uprights and slanted bars on one side of the road. */
function addSide(
  { main, near, lattice }: CageParts,
  { steel, plate, lacing }: Cage,
  { tops, crossed, onPiers }: Truss,
  node: Node,
  aside: number,
): void {
  const last = tops.length - 1
  const top = (i: number): Local => node(i, aside, tops[i] ?? 0)
  const foot = (i: number): Local => node(i, aside, 0)
  const open = (beam: Beam): void => {
    addEdges(main, beam, steel)
    addLacing(lattice, beam, lacing)
  }
  for (let i = 0; i < last; i++) {
    const { low, top: high, thick } = CHORD
    addBeam(main, { from: foot(i), to: foot(i + 1), across: UP, deep: low, thick }, steel)
    if (i === 0 || i === last - 1)
      open({ from: i === 0 ? foot(0) : top(i), to: top(i + 1), across: ASIDE, ...END_POST })
    else addBeam(main, { from: top(i), to: top(i + 1), across: UP, deep: high, thick }, steel)
  }
  for (let i = 1; i < last; i++) {
    const thick = onPiers.includes(i) ? UPRIGHT.onPier : UPRIGHT.thick
    open({ from: foot(i), to: top(i), across: ASIDE, deep: UPRIGHT.deep, thick })
    for (const [place, half] of [
      [foot(i), PLATE.half * 1.15],
      [top(i), PLATE.half],
    ] as const)
      addPlates(near, place, half, plate)
  }
  for (let i = 1; i < last - 1; i++)
    for (const [a, b] of slantedIn(i, last, onPiers, crossed))
      addBeam(main, { from: top(a), to: foot(b), across: ASIDE, ...SLANTED }, steel)
}

/** The slanted bars of one field: from the upper end at one upright down to the lower end at the next. */
export function slantedIn(
  field: number,
  last: number,
  onPiers: readonly number[],
  crossed: boolean,
): readonly (readonly [top: number, foot: number])[] {
  const [down, up] = [
    [field, field + 1],
    [field + 1, field],
  ] as const
  if (crossed && field * 2 + 1 === last) return [down, up]
  const [first, second] = onPiers
  // On the piers they come down to both sides. Between them they meet in the middle.
  if (first !== undefined && second !== undefined) {
    if (field < first) return [up]
    if (field >= second) return [down]
  }
  return [field * 2 < last ? down : up]
}

/** Steel plates on both faces of a joint. */
function addPlates(track: Track, [along, aside, up]: Local, half: number, stuff: Stuff): void {
  for (const way of [-1, 1]) {
    const face = aside + way * PLATE.out
    const { high } = PLATE
    track.face(
      [
        [along - half, face, up - high],
        [along + half, face, up - high],
        [along + half * 0.8, face, up + high],
        [along - half * 0.8, face, up + high],
      ],
      [0, way, 0],
      stuff,
    )
  }
}

/** Everything above the road: crossed beams from upright to upright, and a stiff frame at every one of them. */
function addRoof(
  { near, far, lattice }: CageParts,
  { aside, steel, lacing }: Cage,
  { tops }: Truss,
  node: Node,
): void {
  const last = tops.length - 1
  const open = (from: Local, to: Local, across: Local, size: typeof ABOVE | typeof BRACE): void => {
    const beam = { from, to, across, ...size }
    addEdges(near, beam, steel)
    addLacing(lattice, beam, lacing)
    addBeam(far, { ...beam, deep: size.deep * 0.45 }, steel)
  }
  const top = (i: number): number => tops[i] ?? 0
  for (let i = 1; i < last - 1; i++)
    for (const side of [-1, 1])
      open(node(i, side * aside, top(i)), node(i + 1, -side * aside, top(i + 1)), UP, ABOVE)
  for (let i = 1; i < last; i++) {
    const at = (share: number, up: number): Local => node(i, share * aside, up)
    const high = top(i)
    open(at(-1, high), at(1, high), UP, ABOVE)
    if (high > HIGH) {
      const [flat, knee] = [high - HANGS.high, high - HANGS.knee]
      open(at(-1 / 3, flat), at(1 / 3, flat), UP, ABOVE)
      for (const side of [-1, 1]) {
        open(at(side, knee), at(side / 3, flat), UP, ABOVE)
        open(at(0, high), at(side / 3, flat), UP, BRACE)
      }
      continue
    }
    const low = high - HANGS.low
    open(at(-1, low), at(1, low), UP, ABOVE)
    for (let k = 0; k < 6; k++) {
      const [a, b] = [k / 3 - 1, (k + 1) / 3 - 1]
      open(at(a, k % 2 ? low : high), at(b, k % 2 ? high : low), UP, BRACE)
    }
  }
}
