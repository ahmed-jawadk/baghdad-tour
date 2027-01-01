import type { Local, Shaper } from '../shaper.ts'
import { smooth, type Stuff } from '../stuff.ts'
import type { BridgeDesign, Deck } from './design.ts'
import type { Track } from './track.ts'

const GLASS = smooth('#f3ecdc')

/** Metres from the footpath to the light. */
const LANTERNS = { top: 4.3, second: 3.35, aside: 0.5 } as const
const ARMS = { top: 7.4, road: 1.9, river: 1.2, drop: 0.55 } as const

/** A lamp at every pier and in the middle of every span, on both sides. */
export function addLamps(track: Track, model: Shaper, design: BridgeDesign, deck: Deck): void {
  const ends = [0, ...deck.piers, track.long]
  const places = ends
    .slice(1)
    .flatMap((end, i) => [((ends[i] ?? 0) + end) / 2, ...(i < deck.piers.length ? [end] : [])])
  for (const along of places)
    ([-1, 1] as const).forEach((side, i) => {
      const foot = track.place(along, side * (deck.slab + (design.paths[i] ?? 0) - 0.1), 0.2)
      if (design.lamp === 'lanterns') addLanterns(model, foot, side, design.stuff.post)
      else addArms(model, foot, side, design.stuff.post)
    })
}

/** An old post with two lanterns: one on top, and a lower one beside it. */
function addLanterns(model: Shaper, [right, front, up]: Local, side: number, stuff: Stuff): void {
  const { top, second, aside } = LANTERNS
  model.turned(
    [right, front, up],
    [
      [0, 0.21],
      [0.5, 0.19],
      [0.62, 0.11],
      [1.25, 0.1],
      [1.35, 0.13],
      [1.45, 0.075],
      [top, 0.055],
    ],
    8,
    stuff,
  )
  const inner = front - side * aside
  model.rod([right, front, up + second - 0.55], [right, inner, up + second - 0.05], 0.035, stuff, 4)
  model.rod([right, front, up + second - 0.1], [right, inner, up + second - 0.05], 0.03, stuff, 4)
  addLantern(model, [right, front, up + top], stuff)
  addLantern(model, [right, inner, up + second], stuff)
}

/** Six panes that get wider upwards, below a pointed cap. */
export function addLantern(model: Shaper, place: Local, stuff: Stuff): void {
  const options = { facets: true }
  const part = (from: number, outline: readonly (readonly [number, number])[], of: Stuff): void =>
    model.turned([place[0], place[1], place[2] + from], outline, 6, of, options)
  part(
    0,
    [
      [0, 0.03],
      [0.08, 0.14],
      [0.1, 0.14],
    ],
    stuff,
  )
  part(
    0.1,
    [
      [0, 0.13],
      [0.42, 0.22],
    ],
    GLASS,
  )
  part(
    0.52,
    [
      [0, 0.1],
      [0.001, 0.27],
      [0.06, 0.26],
      [0.2, 0.13],
      [0.3, 0.05],
      [0.42, 0.01],
    ],
    stuff,
  )
}

/** A high post with an arm above the road, and a shorter and lower one on the side of the river. */
function addArms(model: Shaper, [right, front, up]: Local, side: number, stuff: Stuff): void {
  const { top, road, river, drop } = ARMS
  model.rod([right, front, up], [right, front, up + top], 0.1, stuff, 7, 0.055)
  model.box([right, front, up], [0.3, 0.3, 0.6], stuff)
  for (const [reach, high] of [
    [-side * road, top - 0.1],
    [side * river, top - drop],
  ] as const) {
    const end = front + reach
    model.rod([right, front, up + high - 0.25], [right, end, up + high], 0.035, stuff, 4)
    const lamp = end + Math.sign(reach) * 0.2
    model.box([right, lamp, up + high - 0.02], [0.26, 0.62, 0.12], stuff, { floor: true })
    model.box([right, lamp, up + high - 0.06], [0.18, 0.44, 0.05], GLASS, { floor: true })
  }
}
