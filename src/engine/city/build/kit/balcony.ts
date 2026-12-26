import { BALCONY, IRON_COLOUR } from '@/config/facade.ts'
import { rgb, type Rgb } from '../mesh-writer.ts'
import { shade, type WallFrame } from './wall-frame.ts'

interface Place {
  /** Metres along the wall to the middle of the balcony. */
  readonly along: number
  readonly width: number
  /** Height of its floor. */
  readonly floor: number
}

/** A concrete slab with a closed parapet, as on houses from the last decades. */
export function addConcreteBalcony(
  frame: WallFrame,
  { along, width, floor }: Place,
  colour: Rgb,
): void {
  const { depth, slab, rail } = BALCONY
  frame.add(along, depth / 2, floor - 0.05, [width, depth, slab], shade(colour, 1.08))
  frame.add(along, depth - 0.03, floor + 0.09, [width, 0.07, rail - 0.13], shade(colour, 0.92))
  for (const side of [-1, 1])
    frame.addFine(
      along + (side * (width - 0.07)) / 2,
      depth / 2,
      floor + 0.09,
      [0.07, depth - 0.1, rail - 0.13],
      shade(colour, 0.92),
    )
}

/** An iron balcony on curved brackets, as on Al-Rashid Street. */
export function addIronBalcony(
  frame: WallFrame,
  { along, width, floor }: Place,
  colour: Rgb,
): void {
  const { depth, slab, rail } = BALCONY
  const iron = rgb(IRON_COLOUR)
  frame.add(along, depth / 2, floor - slab, [width, depth, slab], shade(colour, 1.06))
  frame.addRailing(along, depth - 0.04, floor, [width - 0.04, 0.03, rail], iron)
  for (const side of [-1, 1]) {
    const end = along + side * (width / 2 - 0.04)
    frame.addRailing(end, depth / 2, floor, [0.03, depth - 0.08, rail], iron)
    const bracket = along + side * (width / 2 - 0.3)
    frame.addFine(bracket, 0.36, floor - slab - 0.43, [0.16, 0.72, 0.24], shade(colour, 0.94), {
      lean: -0.38,
    })
  }
}
