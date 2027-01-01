import { Facade } from '../../kit/facade.ts'
import { arch, rectangle, type Arch } from '../../kit/outlines.ts'
import { addArchFrame, archedOpening, DARK_ROOM } from '../../kit/parts.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { carved, smooth, stone } from '../../kit/stuff.ts'
import { GABLE } from './sizes.ts'

const STONE = stone('#cfbd9b', 0.35)
const INNER = stone('#dccdb0', 0.5)
const BAND = smooth('#6a3238')
const PLASTER = smooth('#e2d9c4')
const FIELD = smooth('#e4e0d4')
/** In place of the writing, which we don't copy. */
const ORNAMENT = carved('#d6d1c3', 1.1)
const GREEN = carved('#4d5f56', 0.42)
const TABLET = smooth('#35453d')
const WOOD = smooth('#6a3526')
const WHITE_IRON = smooth('#e6e2d8')
const IRON = smooth('#2e2c2b')

/** Its right half from the foot up, as metres from the middle and above the floor. Read from the photo of the front. */
const HALF = [
  [6.3, -2],
  [6.3, 2.9],
  [3.2, 8.4],
  [2.85, 8.95],
  [2.4, 9.4],
] as const
const NICHE = { width: 4.1, spring: 7.5, top: 9.9, deep: 0.85 } as const
const DOOR = { wide: 2.9, high: 2.75 } as const
const PANEL = { foot: 3.25, frame: 0.42 } as const

/** The outline of the front, `less` metres smaller on all sides but its foot. */
function outlineOf(less: number): number[] {
  const { half, high, deck } = GABLE
  const right = HALF.map(([aside, up]) => [aside - less, up - (up > 4 ? less * 0.6 : 0)] as const)
  const left = [...right].reverse().map(([aside, up]) => [-aside, up] as const)
  const points = [...right, [0, high - less * 1.25] as const, ...left]
  return points.flatMap(([aside, up]) => [half + aside, deck + up])
}

/** The tall pointed front of pale stone with its dark bands, and the door below a field of ornament. */
export function addGable(model: Shaper, near: Shaper): void {
  const { half, deck, out, deep } = GABLE
  const face = new Facade(model, [-half, out], [half, out])
  const fine = new Facade(near, [-half, out], [half, out])
  const outline = outlineOf(0)
  const niche: Arch = {
    ...{ middle: half, width: NICHE.width, foot: deck - 0.2 },
    ...{ spring: deck + NICHE.spring, top: deck + NICHE.top },
  }
  const tablets = [-1, 1].map((side): Arch => ({
    ...{ middle: half + side * 3.45, width: 1.25, foot: deck + 1.35 },
    ...{ spring: deck + 2.2, top: deck + 2.95 },
  }))
  face.wall(
    outline,
    [
      archedOpening(niche, NICHE.deep, INNER, null),
      ...tablets.map((shape) => archedOpening(shape, 0.12, INNER, TABLET)),
    ],
    STONE,
  )
  face.edge(outline, -deep - out, 0, PLASTER)
  const back = new Facade(model, [half, -deep], [-half, -deep])
  back.sheet([outline], PLASTER, 0)
  face.raised([outlineOf(0.06), outlineOf(0.46)], 0, 0.1, BAND)
  addArchFrame(face, niche, 0.34, 0.16, BAND)
  addNiche(face, fine, niche)
  for (const side of [-1, 1]) addLamp(near, side)
}

/** What you see in the niche: the door, and above it a pale field in a dark green frame. */
function addNiche(face: Facade, fine: Facade, niche: Arch): void {
  const { half, deck } = GABLE
  const back = -NICHE.deep
  const [foot, side] = [deck + PANEL.foot, NICHE.width / 2]
  face.sheet([arch(niche)], INNER, back)
  const field = (less: number): number[] =>
    arch({
      ...{ ...niche, width: NICHE.width - less * 2 - 0.1, foot: foot + less },
      ...{ spring: niche.spring, top: niche.top - less * 1.35 - 0.05 },
    })
  face.raised([field(0), field(PANEL.frame)], back, back + 0.08, GREEN)
  face.sheet([field(PANEL.frame)], FIELD, back + 0.03)
  const middle = { width: NICHE.width - 1.9, foot: foot + 1, spring: niche.spring - 0.3 }
  fine.raised(
    [arch({ ...niche, ...middle, top: niche.top - 1.4 })],
    back + 0.03,
    back + 0.07,
    ORNAMENT,
  )

  const [left, right, top] = [half - DOOR.wide / 2, half + DOOR.wide / 2, deck + DOOR.high]
  face.raised(
    [
      rectangle(half - side + 0.2, deck, half + side - 0.2, top + 0.3),
      rectangle(left, deck, right, top),
    ],
    back,
    back + 0.14,
    STONE,
  )
  face.sheet([rectangle(left, deck, right, top)], DARK_ROOM, back + 0.02)
  for (const [from, to] of [
    [left, left + 0.75],
    [right - 0.75, right],
  ] as const)
    face.sheet([rectangle(from, deck, to, top - 0.5)], WOOD, back + 0.05)
  for (let i = 0; i <= 12; i++)
    fine.box(left + (i / 12) * DOOR.wide, top - 0.48, back + 0.06, [0.035, 0.03, 0.46], WHITE_IRON)
  for (const up of [top - 0.52, top - 0.04])
    fine.box(half, up, back + 0.06, [DOOR.wide, 0.05, 0.05], WHITE_IRON)
}

/** Small lamps on the dark band beside the niche. */
function addLamp(near: Shaper, side: number): void {
  const right = side * (NICHE.width / 2 + 0.17)
  for (const up of [3.1, 6.9])
    near.box([right, GABLE.out + 0.3, GABLE.deck + up], [0.2, 0.24, 0.42], IRON, {
      ...{ top: [0.6, 0.6], floor: true },
    })
}
