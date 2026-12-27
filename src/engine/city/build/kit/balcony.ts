import { BALCONY, IRON_COLOUR, RASHID } from '@/config/facade.ts'
import { rgb, type Corner, type MeshWriter, type Rgb } from '../mesh-writer.ts'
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
  white = false,
): void {
  const { depth, slab } = BALCONY
  frame.add(along, depth / 2, floor - slab, [width, depth, slab], shade(colour, 1.06))
  frame.addFine(
    along,
    depth / 2 - 0.05,
    floor - slab - 0.07,
    [width - 0.16, depth - 0.1, 0.07],
    shade(colour, 0.98),
  )
  addBars(frame, { along, width, floor }, white)
  for (const side of [-1, 1]) {
    const bracket = along + side * (width / 2 - 0.3)
    frame.addFine(bracket, 0.36, floor - slab - 0.43, [0.16, 0.72, 0.24], shade(colour, 0.94), {
      lean: -0.38,
    })
  }
}

/** One balcony in front of the whole house. Iron beams carry it, and you see them from the street. */
export function addLongBalcony(
  mesh: MeshWriter,
  frame: WallFrame,
  { along, width, floor }: Place,
  colour: Rgb,
  white: boolean,
): void {
  const { depth, slab } = BALCONY
  const light = shade(colour, 1.06)
  frame.add(along, depth / 2, floor - slab + 0.02, [width, depth, slab - 0.02], light)
  frame.add(along, depth - 0.05, floor - slab - 0.08, [width, 0.12, slab + 0.08], light)
  const from = along - width / 2
  const corner = (u: number, away: number): Corner => [
    ...frame.point(from + u, away),
    floor - slab + 0.015,
  ]
  mesh.quad(
    [corner(width, depth), corner(0, depth), corner(0, 0), corner(width, 0)],
    [0, 0, -1],
    rgb(RASHID.vault),
    'joists',
    [
      [width, depth, 0, 0],
      [0, depth, 0, 0],
      [0, 0, 0, 0],
      [width, 0, 0, 0],
    ],
  )
  addBars(frame, { along, width, floor }, white)
}

/** The iron bars on three sides, with a wooden rail on top. */
function addBars(frame: WallFrame, { along, width, floor }: Place, white: boolean): void {
  const { depth, rail } = BALCONY
  const iron = rgb(white ? RASHID.whitePaint : IRON_COLOUR)
  frame.addRailing(along, depth - 0.04, floor, [width - 0.04, 0.03, rail], iron)
  frame.addFine(along, depth - 0.04, floor + rail, [width, 0.08, 0.05], rgb(RASHID.wood))
  for (const side of [-1, 1]) {
    const end = along + side * (width / 2 - 0.04)
    frame.addRailing(end, depth / 2, floor, [0.03, depth - 0.08, rail], iron)
  }
}
