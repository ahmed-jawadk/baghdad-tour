/** The minaret of old Baghdad: a round shaft of patterned brick, a gallery on rows of niches, and a ribbed cap. */
import { domeRings } from './outlines.ts'
import { addFinial, addHoneycomb, addRibbed, addStages, type Stage } from './parts.ts'
import type { Shaper } from './shaper.ts'
import { closing, type Stuff } from './stuff.ts'

export interface Gallery {
  /** Heights of the lowest niche, of the floor and of the top of the railing. */
  readonly comb: number
  readonly floor: number
  readonly rail: number
  readonly radius: number
}

export interface Minaret {
  /** Where the round shaft begins: on a roof or on its square foot. */
  readonly foot: number
  /** From the bottom up. Most have one gallery, الآصفية has two. */
  readonly galleries: readonly Gallery[]
  /** The radius of the shaft below the first gallery, and then above every one. */
  readonly radii: readonly number[]
  /** Heights of the collar below the cap, of the cap and of its tip. */
  readonly neck: number
  readonly cap: number
  readonly tip: number
  /** Metres of the coloured band below the niches. */
  readonly band: number
  readonly stuff: {
    readonly shaft: Stuff
    /** The shaft above the last gallery, when it has a pattern of its own. */
    readonly upper?: Stuff
    readonly band: Stuff
    readonly comb: Stuff
    readonly shade: Stuff
    readonly rail: Stuff
    readonly collar: Stuff
    readonly cap: Stuff
    readonly finial: Stuff
  }
  /** Rows of niches below a gallery. */
  readonly rows?: number
  /** Ribs of the cap. 0 makes it smooth, like a small dome. */
  readonly ribs?: number
  readonly finial?: number
}

/** Shafts become a little narrower towards the top. */
const TAPER = 0.97
const AROUND = 16

/** A piece of the tower whose pattern closes around it without a seam. */
const piece = (high: number, foot: number, stuff: Stuff, head = foot): Stage => ({
  ...{ high, foot, head, stuff: closing(stuff, Math.max(foot, head)) },
})

/** `near` gets the single niches. From far away, a plain cone stands in for them. */
export function addMinaret(
  model: Shaper,
  near: Shaper,
  [right, front]: readonly [number, number],
  minaret: Minaret,
): void {
  const { foot, galleries, radii, neck, cap, tip, band, stuff, rows = 3, ribs = 18 } = minaret
  let from = foot
  galleries.forEach(({ comb, floor, rail, radius }, i) => {
    const shaft = radii[i] ?? 1
    const head = shaft * TAPER
    addStages(
      model,
      [right, front, from],
      [piece(comb - band - from, shaft, stuff.shaft, head), piece(band, head + 0.05, stuff.band)],
      24,
    )
    addHoneycomb(
      near,
      [right, front, comb],
      { from: head + 0.07, to: radius - 0.06, high: floor - comb, rows, around: AROUND },
      stuff.comb,
      stuff.shade,
    )
    model.turned(
      [right, front, comb],
      [
        [0, head],
        [floor - comb, radius - 0.18],
      ],
      24,
      stuff.comb,
    )
    addStages(model, [right, front, floor], [piece(rail - floor, radius, stuff.rail)], 24)
    from = rail - 0.02
  })
  const thin = radii[galleries.length] ?? 1
  const last: Stage[] = [
    piece(neck - from, thin, stuff.upper ?? stuff.shaft, thin * TAPER),
    piece(cap - neck, thin * TAPER + 0.05, stuff.collar),
  ]
  addStages(model, [right, front, from], last, 24)
  addCap(model, [right, front], { foot: cap, tip, radius: thin, ribs, stuff: stuff.cap })
  addFinial(model, [right, front, tip - 0.05], minaret.finial ?? 1.4, stuff.finial)
}

/** Like a peeled orange: it swells a little above the collar and closes to a point. */
function addCap(
  model: Shaper,
  [right, front]: readonly [number, number],
  {
    foot,
    tip,
    radius,
    ribs,
    stuff,
  }: { foot: number; tip: number; radius: number; ribs: number; stuff: Stuff },
): void {
  const high = tip - foot
  if (ribs === 0) {
    const rings = domeRings(radius * 1.04, high)
    model.turned([right, front, foot], rings, 24, closing(stuff, radius))
    return
  }
  addRibbed(
    model,
    [right, front, foot],
    (
      [
        [0, 1.02],
        [0.2, 1.2],
        [0.42, 1.19],
        [0.64, 0.95],
        [0.85, 0.5],
        [1, 0.05],
      ] as const
    ).map(([up, wide]) => [up * high, wide * radius]),
    { ribs, deep: 0.13, stuff },
  )
}
