import type { Ring } from '@/engine/city/build/lathe.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { smooth, stone, tiles } from '../kit/stuff.ts'
import { roundOf, type ModelBuilder, type Solid } from '../model.ts'

/** Ismail Fatah Al-Turk, 1983: a dome of 40 m, split in two halves that have slid apart. */
const TURQUOISE = tiles('plain', '#2a9ea6', 1.6)
const INSIDE = tiles('plain', '#2b7f8c', 1.6)
const RIM = tiles('plain', '#47b0b3', 1.2)
const PAVING = stone('#d9cfbb')
const EDGE = smooth('#e4dccb')
const STEEL = smooth('#d8d4cc')

/** Height and radius, read from a photo from the front. The dome is widest above the ground, like a drop. */
const DOME: readonly Ring[] = [
  [0, 18.6],
  [2, 19.9],
  [4, 21],
  [8, 22.6],
  [12, 23.3],
  [16, 22.9],
  [20, 21.4],
  [24, 18.9],
  [28, 15.4],
  [32, 11.2],
  [35, 7.6],
  [38, 3.4],
  [40, 0.02],
]
const THICK = 2.7
/** How far the halves stand apart, and how far they slid along each other. Both from the same photo. */
const APART = { gap: 17.8, slide: 25.4 } as const
const PLATFORM = { radius: 95, high: 0.45 } as const

export const buildShaheed: ModelBuilder = (site, { main }) => {
  // On the map a wide avenue comes from the west-south-west. From there the halves look as in the photo.
  const model = new Shaper(main, site.x, site.y, (-119 * Math.PI) / 180)
  addPlatform(model)
  const { gap, slide } = APART
  const halves = [model.at(-gap / 2, slide / 2), model.at(gap / 2, -slide / 2, Math.PI)]
  halves.forEach(addHalf)
  addFlag(model)
  return [
    // A place to remember. The motorcycle stays outside.
    roundOf(model, [0, 0], PLATFORM.radius, -0.5, 1.2),
    ...halves.map((half): Solid => ({ ring: half.worldRing(footOf()), foot: 0, top: 36 })),
  ]
}

/** Half a circle as wide as the dome. */
const footOf = (): number[] =>
  Array.from({ length: 9 }, (_, i) => {
    const angle = Math.PI / 2 + (i / 8) * Math.PI
    return [Math.cos(angle) * 23, -Math.sin(angle) * 23]
  }).flat()

/** One half: the shell from outside and from inside, and the broad edge where it was cut. It opens to the right. */
function addHalf(model: Shaper): void {
  const { high } = PLATFORM
  const half = { from: Math.PI / 2, sweep: Math.PI }
  model.turned([0, 0, high], DOME, 40, TURQUOISE, half)
  const inner = DOME.map(([up, radius]): Ring => [
    Math.min(up, 40 - THICK * 1.5),
    Math.max(0.02, radius - THICK * (0.75 + 0.25 * (radius / 23))),
  ])
  const wall = inner.map(([up, radius]): readonly [number, number] => [radius, up + high])
  // The inside is the same shape turned towards the middle, so its rings run the other way round.
  for (let ring = 1; ring < inner.length; ring++) addInside(model, wall[ring - 1], wall[ring])
  for (const side of [1, -1])
    for (let ring = 1; ring < DOME.length; ring++) {
      const at = (list: readonly Ring[], i: number): Local => {
        const [up, radius] = list[i] ?? [0, 0]
        return [0, radius * side, up + high]
      }
      const corners = [at(DOME, ring - 1), at(DOME, ring), at(inner, ring), at(inner, ring - 1)]
      model.face(side > 0 ? corners.reverse() : corners, RIM)
    }
}

type Step = readonly [radius: number, up: number] | undefined

function addInside(model: Shaper, low: Step, high: Step, sides = 28): void {
  if (!low || !high) return
  const corner = ([radius, up]: readonly [number, number], side: number): number => {
    const angle = Math.PI / 2 + (side / sides) * Math.PI
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const rise = Math.hypot(high[0] - low[0], high[1] - low[1]) || 1
    const flat = (high[1] - low[1]) / rise
    const normal: Local = [-c * flat, s * flat, (high[0] - low[0]) / rise]
    const place: Local = [c * radius, -s * radius, up]
    return model.corner(place, normal, INSIDE, (side / sides) * Math.PI * 20, up, 40)
  }
  for (let side = 0; side < sides; side++) {
    const [a, b, c, d] = [
      corner(low, side),
      corner(low, side + 1),
      corner(high, side + 1),
      corner(high, side),
    ] as const
    model.triangle(a, c, b)
    model.triangle(a, d, c)
  }
}

function addPlatform(model: Shaper): void {
  const { radius, high } = PLATFORM
  model.turned(
    [0, 0, -0.3],
    [
      [0, radius],
      [high + 0.3, radius],
      [high + 0.3, radius - 0.6],
      [high + 0.299, 0.02],
    ],
    72,
    PAVING,
  )
  model.turned(
    [0, 0, high],
    [
      [0, radius],
      [0.55, radius],
      [0.55, radius - 0.5],
      [0, radius - 0.5],
    ],
    72,
    EDGE,
  )
}

/** The pole of the flag that hangs between the halves. */
function addFlag(model: Shaper): void {
  model.rod([0, 0, PLATFORM.high], [0, 0, 9], 0.09, STEEL, 6)
}
