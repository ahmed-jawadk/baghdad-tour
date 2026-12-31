import type { Ring } from '@/engine/city/build/lathe.ts'
import { Facade, type Opening } from './facade.ts'
import { arch, domeRings, rectangle, type Arch } from './outlines.ts'
import type { Local, Shaper } from './shaper.ts'
import { polished, smooth, type Stuff } from './stuff.ts'

export const GOLD = polished('#d8a53a')
export const DARK_ROOM = smooth('#241f1b')
export const DARK_GLASS = polished('#3b4147')

/** Golden balls on a rod, on top of every dome and minaret. `high` is the height of all of it. */
export function addFinial(
  shaper: Shaper,
  [right, front, up]: Local,
  high: number,
  stuff = GOLD,
): void {
  const ball = high * 0.13
  shaper.rod([right, front, up - 0.1], [right, front, up + high], high * 0.022, stuff, 5, 0.01)
  for (const [at, size] of [
    [0.14, 1],
    [0.38, 0.8],
    [0.57, 0.55],
  ] as const)
    shaper.turned(
      [right, front, up + high * at - ball * size],
      [0, 0.3, 0.6, 1, 1.4, 1.7, 2].map((s): Ring => [
        s * ball * size,
        Math.max(0.01, Math.sqrt(Math.max(0, 1 - (s - 1) ** 2)) * ball * size),
      ]),
      8,
      stuff,
    )
}

export interface DomeOptions {
  readonly radius: number
  readonly high: number
  readonly stuff: Stuff
  /** How many motifs of its pattern go around it. */
  readonly motifs?: number
  readonly sides?: number
  readonly belly?: number
  readonly shoulder?: number
  readonly finial?: number
}

export function addDome(
  shaper: Shaper,
  place: Local,
  { radius, high, stuff, motifs, sides = 40, belly, shoulder, finial = high * 0.24 }: DomeOptions,
): void {
  closeBelow(shaper, place, radius, stuff)
  shaper.turned(place, domeRings(radius, high, { belly, shoulder }), sides, stuff, { motifs })
  if (finial > 0) addFinial(shaper, [place[0], place[1], place[2] + high], finial)
}

/**
 * A dome or a cap made of round ribs, like a peeled orange. `outline` is the height and radius of the ribs, and `deep`
 * is the share of the radius that the grooves between them go inwards.
 */
export function addRibbed(
  shaper: Shaper,
  place: Local,
  outline: readonly Ring[],
  { ribs, deep, stuff, steps = 4 }: { ribs: number; deep: number; stuff: Stuff; steps?: number },
): void {
  closeBelow(shaper, place, outline[0]?.[1] ?? 0, stuff)
  const [right, front, up] = place
  const rib = (Math.PI * 2) / ribs
  const corner = (ring: number, angle: number, middle: number): number => {
    const [height, radius] = outline[ring] ?? [0, 0]
    const [low, thick] = outline[ring - 1] ?? [height, radius]
    const [high, thin] = outline[ring + 1] ?? [height, radius]
    const long = Math.hypot(high - low, thick - thin) || 1
    // Where in its rib the corner is, seen from the side of its own face, so the groove keeps a sharp edge.
    const turn = (ribs / 2) * (((middle % rib) + rib) % rib) + (ribs / 2) * (angle - middle)
    const reach = 1 - deep * (1 - Math.sin(turn))
    const lean = -deep * (ribs / 2) * Math.cos(turn)
    const size = Math.hypot(reach, lean)
    const [out, along] = [reach / size, lean / size]
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const rise = (high - low) / long
    return shaper.corner(
      [right + c * radius * reach, front - s * radius * reach, up + height],
      [(c * out - s * along) * rise, (-s * out - c * along) * rise, (thick - thin) / long],
      stuff,
      angle * radius,
      up + height,
      up + (outline.at(-1)?.[0] ?? 0),
    )
  }
  const count = ribs * steps
  for (let ring = 1; ring < outline.length; ring++)
    for (let side = 0; side < count; side++) {
      const [from, to] = [(side / count) * Math.PI * 2, ((side + 1) / count) * Math.PI * 2]
      const middle = (from + to) / 2
      const [a, b, c, d] = [
        corner(ring - 1, from, middle),
        corner(ring - 1, to, middle),
        corner(ring, to, middle),
        corner(ring, from, middle),
      ] as const
      shaper.triangle(a, b, c)
      shaper.triangle(a, c, d)
    }
}

/** One piece of a minaret from the bottom up: its height, the radius at its foot and at its top. */
export interface Stage {
  readonly high: number
  readonly foot: number
  readonly head?: number
  readonly stuff: Stuff
}

/** A tower of round pieces on top of each other. Returns the height where it ends. */
export function addStages(
  shaper: Shaper,
  [right, front, up]: Local,
  stages: readonly Stage[],
  sides = 20,
): number {
  let at = up
  for (const { high, foot, head = foot, stuff } of stages) {
    closeBelow(shaper, [right, front, at], foot, stuff)
    shaper.turned(
      [right, front, at],
      [
        [0, foot],
        [high, head],
      ],
      sides,
      stuff,
    )
    at += high
    // A flat ring closes the step to a narrower piece above.
    shaper.turned(
      [right, front, at],
      [
        [0, head],
        [0.001, 0.01],
      ],
      sides,
      stuff,
    )
  }
  return at
}

/** The stone honeycomb (مقرنص) below a balcony: rows of small niches, each a little wider than the row below. */
export function addHoneycomb(
  shaper: Shaper,
  [right, front, up]: Local,
  {
    from,
    to,
    high,
    rows,
    around,
  }: { from: number; to: number; high: number; rows: number; around: number },
  stuff: Stuff,
  shade: Stuff,
): void {
  const row = high / rows
  for (let r = 0; r < rows; r++) {
    const low = from + ((to - from) * r) / rows
    const wide = from + ((to - from) * (r + 1)) / rows
    const foot = up + r * row
    for (let i = 0; i < around; i++) {
      const angle = ((i + (r % 2) / 2) / around) * Math.PI * 2
      const cell = shaper.at(right, front, angle)
      const half = Math.tan(Math.PI / around) * wide
      // The two edges of a niche stand out, and its middle goes deep into the wall.
      const [a, b]: [Local, Local] = [
        [half, wide, foot + row],
        [-half, wide, foot + row],
      ]
      const [p, q]: [Local, Local] = [
        [half * 0.94, low, foot],
        [-half * 0.94, low, foot],
      ]
      const middle: Local = [0, low - row * 0.45, foot + row * 0.42]
      const tip: Local = [0, wide, foot + row]
      cell.face([p, a, middle], stuff)
      cell.face([b, q, middle], stuff)
      cell.face([q, p, middle], stuff)
      // Below the pointed hood there is always shade.
      cell.face([a, tip, middle], shade)
      cell.face([tip, b, middle], shade)
    }
  }
  closeBelow(shaper, [right, front, up + high], to, stuff)
}

/** The underside of something round that stands out. Without it, you would look through the gap into the sky. */
function closeBelow(shaper: Shaper, place: Local, radius: number, stuff: Stuff): void {
  shaper.turned(
    place,
    [
      [0, radius * 0.4],
      [0.001, radius],
    ],
    24,
    stuff,
  )
}

/** An arched opening that is ready to be cut into a wall. */
export const archedOpening = (
  shape: Arch,
  deep: number,
  side: Stuff,
  back: Stuff | null,
): Opening => ({ shape: arch(shape), deep, side, back })

/** A moulding around an arch, `wide` metres broad and standing `out` metres in front of the wall. */
export function addArchFrame(
  wall: Facade,
  shape: Arch,
  wide: number,
  out: number,
  stuff: Stuff,
): void {
  const outer = arch({
    ...shape,
    width: shape.width + wide * 2,
    top: shape.top + wide * 1.25,
  })
  wall.raised([outer, arch(shape)], 0, out, stuff)
}

/** A drum with many flat sides, each one a small wall of its own. */
export function addDrum(
  shaper: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
  sides: number,
  build: (side: Facade, index: number) => void,
): void {
  const corner = (i: number): readonly [number, number] => {
    const angle = ((i - 0.5) / sides) * Math.PI * 2
    const reach = radius / Math.cos(Math.PI / sides)
    return [right + Math.cos(angle) * reach, front - Math.sin(angle) * reach]
  }
  for (let i = 0; i < sides; i++) build(new Facade(shaper, corner(i), corner(i + 1)), i)
}

/** The low wall around a flat roof, along the edge of a facade. */
export function addParapet(wall: Facade, up: number, high: number, stuff: Stuff, out = 0.12): void {
  wall.raised([rectangle(0, up, wall.length, up + high)], -0.3, out, stuff)
}

/** A piece of wall that stands `out` metres in front of another one: a gate. It starts at `along`. */
export function standBefore(
  shaper: Shaper,
  wall: Facade,
  along: number,
  wide: number,
  out: number,
): Facade {
  const [from, to] = [wall.place(along, 0, out), wall.place(along + wide, 0, out)]
  return new Facade(shaper, [from[0], from[1]], [to[0], to[1]])
}
