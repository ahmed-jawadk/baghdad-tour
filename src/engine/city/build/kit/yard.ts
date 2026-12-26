import { GATE_COLOURS, YARD } from '@/config/facade.ts'
import type { Yard } from '../lots.ts'
import { rgb, type Rgb } from '../mesh-writer.ts'
import { pickFrom, shade, type WallFrame } from './wall-frame.ts'

const GOLD = rgb('#b08d4a')

/** Garden wall, posts and metal gates in front of a modern house. */
export function addYard(
  { parts }: Yard,
  frameFor: (line: Yard['parts'][number]['line']) => WallFrame,
  wall: Rgb,
  random: () => number,
): void {
  const paint = rgb(pickFrom(GATE_COLOURS, random))
  const accent = random() < 0.4 ? GOLD : shade(paint, 1.35)
  const picture = Math.min(0.999, random())
  const {
    wall: { thickness },
    post,
  } = YARD
  for (const { kind, line, height } of parts) {
    const frame = frameFor(line)
    const middle = line.length / 2
    if (kind === 'gate' || kind === 'door') {
      const metal = { finish: 'gate', picture, accent } as const
      frame.add(middle, 0, 0.06, [line.length, 0.08, height - 0.06], paint, metal)
      continue
    }
    const thick = kind === 'post' ? post : thickness
    const stone = { finish: 'masonry', picture } as const
    frame.add(middle, 0, -0.3, [line.length, thick, height + 0.3], wall, stone)
    frame.addFine(
      middle,
      0,
      height,
      [line.length + (kind === 'post' ? 0.1 : 0), thick + 0.1, 0.08],
      shade(wall, 1.1),
    )
  }
}

/** A small roof on two pillars in front of the door. */
export function addPorch(frame: WallFrame, colour: Rgb, random: () => number): void {
  const { length } = frame.wall
  const width = 2.6 + random() * Math.min(2, length - 5)
  const along = width / 2 + 0.4 + random() * (length - width - 0.8)
  const light = shade(colour, 1.08)
  frame.add(along, 0.85, 3.02, [width, 1.7, 0.22], light)
  for (const side of [-1, 1])
    frame.add(along + side * (width / 2 - 0.22), 1.48, 0, [0.26, 0.26, 3.02], light)
}
