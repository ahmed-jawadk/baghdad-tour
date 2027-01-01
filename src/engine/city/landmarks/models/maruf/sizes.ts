/**
 * Metres, measured in two photos at once: one from the air and one from the driveway. The map gives their scale. See
 * docs/research/landmark-models.md. Heights are counted from the street, and `behind` from the front of the gable.
 */
import type { Local } from '../../kit/shaper.ts'

/** The pointed front. Its floor lies higher than the street, and a raised driveway leads up to it. */
export const GABLE = { half: 6.3, high: 11.2, deck: 1.5, out: 0.6, deep: 4.6 } as const

/** The lower edge of the blue wings: an ellipse whose back half is longer and a little more pointed. */
export const RIM = {
  ...{ middle: 22.4, front: 23, back: 25.5, aside: 24.6, up: 5.7, thick: 0.4 },
  /** Where the tiles end: beside the gable, and beside the white roof at the back. */
  ...{ from: 7, to: 5.5 },
} as const
/** The walls below it stand further inside. */
export const WALLS = { share: 0.84, high: 5.2 } as const

/** The dark edge between the wings and the white roof. It rises to the middle of the building and falls again. */
const CREST = {
  ...{ middle: 20.5, long: 20.6, aside: 16.5, ends: 0.78 },
  /** Its highest place, and how far it falls from there to both ends. It stays high for a while, then falls faster. */
  ...{ highest: 18.5, up: 13.7, front: 4.4, back: 6.7, soft: 2.5 },
} as const
/** How far the white roof hangs through between its two edges. */
const SAG = { from: 7, share: 0.23 } as const

export const DOME = { behind: 21.7, radius: 6.4, foot: 11.9, top: 19.5 } as const
export const MINARET = {
  ...{ behind: 37.8, foot: 5.9, shaft: 1.75, collar: 2.1, gallery: 3.9, roof: 4.2 },
  ...{ neck: 15.8, corbel: 17.6, parapet: 19.3, open: 20.8, eaves: 22.1, tip: 27.4 },
} as const

/** A place on the lower edge. `side` is 1 on the right-hand side and -1 on the left. */
function onRim(angle: number, side: number): readonly [right: number, front: number] {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  // 0 is the front. Behind the middle, a power above 1 makes the ellipse more pointed.
  const power = c < 0 ? 2 / 1.75 : 1
  const long = c < 0 ? RIM.back : RIM.front
  const behind = RIM.middle - long * Math.sign(c) * Math.abs(c) ** power
  return [side * RIM.aside * s ** power, -behind]
}

/** The angle where the rim is this far from the middle line, in front and at the back. */
const ANGLES = {
  from: Math.asin(RIM.from / RIM.aside),
  to: Math.PI - Math.asin((RIM.to / RIM.aside) ** (1.75 / 2)),
}

/** From the gable along one side to the back. `along` runs from 0 to 1. */
export function rimAt(along: number, side: number): Local {
  const [right, front] = onRim(ANGLES.from + (ANGLES.to - ANGLES.from) * along, side)
  return [right, front, RIM.up]
}

export function crestAt(along: number, side: number): Local {
  const { middle, long, aside, ends, highest, up, front, back, soft } = CREST
  const end = ends * (Math.PI / 2) * 0.97
  const angle = (along * 2 - 1) * end
  const behind = middle + long * Math.sin(angle)
  const reach = long * Math.sin(end)
  const [fall, run] =
    behind < highest ? [front, highest - middle + reach] : [back, middle + reach - highest]
  const high = up - fall * (Math.abs(behind - highest) / run) ** soft
  return [side * aside * Math.cos(angle), -behind, high]
}

/** The white roof between both dark edges. `aside` runs from -1 on the left to 1 on the right. */
export function roofAt(along: number, aside: number): Local {
  const [right, front, high] = crestAt(along, 1)
  const sag = Math.max(0, high - SAG.from) * SAG.share * (1 - aside * aside)
  return [right * aside, front, high - sag]
}

const STEPS = 20
/** The whole edge as an outline, anticlockwise from the gable. `share` makes it smaller around its middle. */
export function ringAt(share: number): number[] {
  const side = (way: number): number[][] =>
    Array.from({ length: STEPS + 1 }, (_, i) => {
      const [right, front] = rimAt(i / STEPS, way)
      return [right * share, -RIM.middle + (front + RIM.middle) * share]
    })
  return [...side(1), ...side(-1).reverse()].flat()
}
