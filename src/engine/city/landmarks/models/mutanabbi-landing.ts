import { RIVER } from '@/config/city.ts'
import { SIGN } from '@/config/facade.ts'
import { RIVER_TAXI_SIGN } from '@/content/shop-signs.ts'
import { addBoat, panelTowards, type BoatLook } from '../kit/boat.ts'
import { Facade } from '../kit/facade.ts'
import type { Local, Shaper } from '../kit/shaper.ts'
import { smooth } from '../kit/stuff.ts'
import {
  blockOf,
  extentOf,
  outlineOf,
  standOn,
  type Direction,
  type ModelBuilder,
  type ModelParts,
  type Solid,
} from '../model.ts'

/** Colours of the photo of December 2024: a blue steel hull, a white roof, and posts and railings in brown. */
const HULL = smooth('#2b62a8')
const HULL_DARK = smooth('#1c3f6b')
const DECK = smooth('#85898a')
const RUST = smooth('#74402f')
const ROOF = smooth('#eceeed')
const ROOF_BELOW = smooth('#b9bdbd')
const PAVING = smooth('#b4ab9d')
const TYRE = smooth('#26272a')
const RING = smooth('#e0662b')
const BOARD = '#1f67ad'
const CHAIRS = [smooth('#2f8f4e'), smooth('#3b74bd')] as const

/** Towards دجلة, which flows past in the south-west. */
const RIVER_SIDE: Direction = [-0.63, -0.78]

/**
 * Metres. The map draws the platform right beside the bank. There our river is not deep enough yet, so it floats
 * `away` metres further out.
 */
const PLATFORM = { deep: 6, away: 8.4, pieces: 3, gap: 0.5, above: 0.85, below: 0.5 } as const
/** The water begins here, measured from the drawn platform towards the city. */
const SHORE = 2.1
const LEVEL = RIVER.level
const FLOOR = LEVEL + PLATFORM.above
const SHELTER = { high: 2.75, fall: 0.28, out: 0.35, every: 3.1, post: 0.045 } as const
const RAIL = { high: 1.05, every: 1.55 } as const
const GANGWAY = { wide: 1.7, high: 1.1, bays: 7 } as const
/** Metres along the platform where the three gangways of the map arrive, and how long the paved way to each one is. */
const GANGWAYS = [
  { along: 6.5, paved: 11.8 },
  { along: 30.6, paved: 9.5 },
  { along: 53.4, paved: 9.5 },
] as const
/** The small stage that the map draws in front of the platform. */
const STAGE = { along: 41.6, wide: 2.4, long: 5.2 } as const

const WHITE = smooth('#e9ebe8')
const SKY = smooth('#8fc0dc')
const YELLOW = smooth('#d9b03c')
const WOOD = smooth('#a98a5e')
const STEEL = smooth('#a9adae')
const GREY = smooth('#2f3336')

/** بلم: white and light blue with a yellow edge, as in docs/research/places/monuments-and-street-life.md, S5. */
const BALAM: BoatLook = {
  ...{ long: 7.6, wide: 1.9, side: 0.48, bow: 0.75, stern: 0.1 },
  roof: { high: 2.05, from: 0.14, to: 0.7 },
  stuff: {
    ...{ hull: SKY, upper: WHITE, edge: YELLOW, inside: smooth('#7fa9bf'), bench: WOOD },
    ...{ frame: STEEL, roof: smooth('#3f86c4'), motor: GREY },
  },
}
const BLUE_BALAM: BoatLook = {
  ...BALAM,
  long: 6.8,
  stuff: { ...BALAM.stuff, hull: HULL_DARK, upper: HULL, edge: WHITE, roof: WHITE },
}
/** عبّارة: the larger boat that carries many people. Its size is our estimate. */
const FERRY: BoatLook = {
  ...{ long: 12.5, wide: 3.3, side: 0.8, bow: 0.6, stern: 0.05 },
  roof: { high: 2.75, from: 0.06, to: 0.74 },
  stuff: { ...BALAM.stuff, hull: HULL_DARK, edge: HULL, roof: WHITE, frame: WHITE },
}

/** مرسى المتنبي: a floating steel platform with a roof, where people wait for the بلم and the ferry. */
export const buildMutanabbiLanding: ModelBuilder = (site, parts) => {
  const ring = outlineOf(site)
  const model = standOn(ring, RIVER_SIDE, parts.main)
  const { left, wide, back } = extentOf(model.localRing(ring))
  const inner = back + PLATFORM.away
  const long = (wide - PLATFORM.gap * (PLATFORM.pieces - 1)) / PLATFORM.pieces
  const gates = GANGWAYS.map(({ along }) => left + along)
  const stage = left + STAGE.along
  for (let i = 0; i < PLATFORM.pieces; i++) {
    const from = left + i * (long + PLATFORM.gap)
    const piece = { from, to: from + long, back: inner, front: inner + PLATFORM.deep }
    // The last piece has no roof, so that larger boats can lie there.
    addPiece(model, parts, piece, { roofed: i < 2, gates, stage })
    if (i > 0) model.box([from - PLATFORM.gap / 2, inner + 3, FLOOR], [1.1, 2.2, 0.05], DECK)
  }
  addStage(model, stage, inner + PLATFORM.deep)
  const solids = gates.map((right, i) =>
    addGangway(model, right, { inner, shore: back - SHORE, paved: GANGWAYS[i]?.paved ?? 9 }),
  )
  const outside = inner + PLATFORM.deep
  addBoat(model.at(left + 11, outside + 2.1), LEVEL, FERRY)
  addBoat(model.at(left + 29.5, outside + 1.3), LEVEL, BALAM)
  addBoat(model.at(stage + 5.9, outside + 1.35, Math.PI), LEVEL, BLUE_BALAM)
  addBoat(model.at(stage + 6.4, outside + 3.9, 0.06), LEVEL, BALAM)
  solids.push(addBoard(model, parts, left + 12.2, back - 24.5))
  return solids
}

interface Piece {
  readonly from: number
  readonly to: number
  readonly back: number
  readonly front: number
}

interface PieceLook {
  readonly roofed: boolean
  /** Where people come from the bank, and where the stage begins. The railing is open there. */
  readonly gates: readonly number[]
  readonly stage: number
}

/** One steel pontoon: a hull, a deck, railings with openings, and a roof on posts. */
function addPiece(model: Shaper, parts: ModelParts, piece: Piece, look: PieceLook): void {
  const { from, to, back, front } = piece
  const [middle, across] = [(from + to) / 2, (back + front) / 2]
  const long = to - from
  const foot = LEVEL - PLATFORM.below
  model.box([middle, across, foot], [long, PLATFORM.deep, FLOOR - foot], HULL, { lid: DECK })
  // A dark line at the water, and a thick steel edge that the boats touch.
  model.box([middle, across, foot], [long + 0.04, PLATFORM.deep + 0.04, 0.72], HULL_DARK)
  model.box([middle, across, FLOOR - 0.2], [long + 0.12, PLATFORM.deep + 0.12, 0.16], HULL_DARK)
  const near = model.into(parts.near)
  for (let right = from + 1.4; right < to - 0.8; right += 2.9)
    near.box([right, front + 0.13, LEVEL + 0.12], [0.52, 0.16, 0.52], TYRE)
  const open = (right: number): boolean => look.gates.some((g) => Math.abs(g - right) < 1.1)
  const boarding = (right: number): boolean =>
    Math.abs(right - look.stage) < 1.5 || Math.abs(right - middle) < 1.6
  addRailing(model, [from, back + 0.1], [to, back + 0.1], open)
  addRailing(model, [from, front - 0.1], [to, front - 0.1], boarding)
  if (look.roofed) addShelter(model, parts, piece)
  addSeats(near, piece, look.roofed)
  // A life ring on the railing.
  const middleOfRing: Local = [from + 2.3, front - 0.02, FLOOR + 0.62]
  const bead = (i: number): Local => [
    middleOfRing[0] + Math.cos((i / 12) * Math.PI * 2) * 0.27,
    middleOfRing[1],
    middleOfRing[2] + Math.sin((i / 12) * Math.PI * 2) * 0.27,
  ]
  for (let i = 0; i < 12; i++) near.rod(bead(i), bead(i + 1), 0.06, i % 3 ? RING : WHITE, 6)
}

type Place = readonly [right: number, front: number]

/** Posts with three bars, in straight pieces between the openings. */
function addRailing(
  model: Shaper,
  [from, front]: Place,
  [to]: Place,
  open: (right: number) => boolean,
): void {
  const count = Math.round((to - from) / RAIL.every)
  const at = (i: number): number => from + 0.08 + ((to - from - 0.16) * i) / count
  for (let i = 0; i <= count; i++) {
    if (!open(at(i))) model.box([at(i), front, FLOOR], [0.055, 0.055, RAIL.high], RUST)
    if (i === count || open(at(i)) || open(at(i + 1))) continue
    for (const [up, thick] of [
      [RAIL.high, 0.06],
      [0.7, 0.03],
      [0.38, 0.03],
    ] as const)
      model.box(
        [(at(i) + at(i + 1)) / 2, front, FLOOR + up - thick / 2],
        [at(i + 1) - at(i), thick, thick],
        RUST,
        { floor: true },
      )
  }
}

/** A roof of ribbed white sheets that falls towards the river, so that the rain runs off. */
function addShelter(model: Shaper, parts: ModelParts, { from, to, back, front }: Piece): void {
  const { high, fall, out, every, post } = SHELTER
  const [low, top] = [FLOOR + high - fall, FLOOR + high]
  const [a, b] = [back - out, front + out]
  const height = (at: number): number => top + ((low - top) * (at - a)) / (b - a)
  const count = Math.round((to - from) / every)
  for (let i = 0; i <= count; i++) {
    const right = from + 0.15 + ((to - from - 0.3) * i) / count
    for (const at of [back + 0.1, front - 0.1])
      model.rod([right, at, FLOOR], [right, at, height(at)], post, RUST, 6)
    model.rod([right, a, height(a) - 0.06], [right, b, height(b) - 0.06], 0.04, RUST, 4)
  }
  for (const at of [back + 0.1, front - 0.1])
    model.rod([from, at, height(at) - 0.03], [to, at, height(at) - 0.03], 0.045, RUST, 4)
  const strip = (
    mesh: Shaper,
    [p, pUp]: readonly [number, number],
    [q, qUp]: readonly [number, number],
  ): void =>
    panelTowards(
      mesh,
      [
        [p, a, height(a) + pUp],
        [q, a, height(a) + qUp],
        [q, b, height(b) + qUp],
        [p, b, height(b) + pUp],
      ],
      [0, 0, 1],
      ROOF,
    )
  const [start, end] = [from - out, to + out]
  const sheet = model.into(parts.near)
  const ribs = Math.round((end - start) / 0.25)
  for (let i = 0; i < ribs; i++) {
    const at = (share: number): number => start + ((end - start) * (i + share)) / ribs
    strip(sheet, [at(0), 0.02], [at(0.6), 0.02])
    strip(sheet, [at(0.6), 0.02], [at(0.8), 0.065])
    strip(sheet, [at(0.8), 0.065], [at(1), 0.02])
  }
  strip(model.into(parts.far), [start, 0.03], [end, 0.03])
  panelTowards(
    model,
    [
      [start, a, height(a)],
      [end, a, height(a)],
      [end, b, height(b)],
      [start, b, height(b)],
    ],
    [0, 0, -1],
    ROOF_BELOW,
  )
  // The folded edge all around.
  for (const at of [a, b])
    model.box([(start + end) / 2, at, height(at) - 0.09], [end - start, 0.03, 0.14], ROOF, {
      floor: true,
    })
  for (const right of [start, end])
    for (const way of [-1, 1])
      panelTowards(
        model,
        [
          [right, a, height(a) - 0.09],
          [right, b, height(b) - 0.09],
          [right, b, height(b) + 0.05],
          [right, a, height(a) + 0.05],
        ],
        [way, 0, 0],
        ROOF,
      )
}

/** Plastic chairs under the roof, in two colours as in the photo, and steel benches in the open. */
function addSeats(near: Shaper, { from, to, back }: Piece, roofed: boolean): void {
  for (let i = 0; i < 9; i++) {
    const right = from + 3.2 + i * 1.7
    if (right > to - 1.5 || (i * 7) % 5 === 1) continue
    if (!roofed) {
      if (i % 3 === 0) {
        near.box([right, back + 1.1, FLOOR + 0.4], [1.5, 0.4, 0.06], RUST, { floor: true })
        for (const side of [-0.6, 0.6])
          near.box([right + side, back + 1.1, FLOOR], [0.07, 0.34, 0.4], RUST)
      }
      continue
    }
    const seat = near.at(right, back + 1.3 + ((i * 3) % 4) * 0.5, (i * 1.3) % 0.9)
    const stuff = CHAIRS[i % 2] ?? CHAIRS[0]
    seat.box([0, 0, FLOOR + 0.4], [0.44, 0.42, 0.05], stuff, { floor: true })
    seat.box([0, -0.2, FLOOR + 0.43], [0.44, 0.04, 0.42], stuff, { floor: true })
    for (const p of [-0.18, 0.18])
      for (const q of [-0.17, 0.17]) seat.box([p, q, FLOOR], [0.045, 0.045, 0.4], stuff)
  }
}

function addStage(model: Shaper, right: number, front: number): void {
  const foot = LEVEL - 0.3
  const middle = front + STAGE.long / 2
  model.box([right, middle, foot], [STAGE.wide, STAGE.long, FLOOR - 0.12 - foot], HULL, {
    lid: DECK,
  })
  for (const side of [-1, 1])
    for (const at of [0.3, STAGE.long - 0.25])
      model.box(
        [right + side * (STAGE.wide / 2 - 0.1), front + at, FLOOR - 0.12],
        [0.14, 0.14, 0.4],
        GREY,
      )
}

interface Way {
  readonly inner: number
  readonly shore: number
  readonly paved: number
}

/** A steel gangway with lattice sides from the bank down to the platform, and the paved way that leads to it. */
function addGangway(model: Shaper, right: number, { inner, shore, paved }: Way): Solid {
  const [top, bottom] = [0.1, FLOOR + 0.06]
  const end = inner + 0.7
  const at = (share: number, side: number, up: number): Local => [
    right + (side * GANGWAY.wide) / 2,
    shore + (end - shore) * share,
    top + (bottom - top) * share + up,
  ]
  const quad = (up: number, way: 1 | -1): void =>
    panelTowards(
      model,
      [at(0, -1, up), at(0, 1, up), at(1, 1, up), at(1, -1, up)],
      [0, 0, way],
      DECK,
    )
  quad(0, 1)
  quad(-0.12, -1)
  for (const side of [-1, 1]) {
    for (const [up, thick] of [
      [-0.06, 0.08],
      [GANGWAY.high, 0.05],
      [GANGWAY.high * 0.5, 0.025],
    ] as const)
      model.rod(at(0, side, up), at(1, side, up), thick, HULL, 6)
    for (let i = 0; i <= GANGWAY.bays; i++) {
      const share = i / GANGWAY.bays
      model.rod(at(share, side, -0.06), at(share, side, GANGWAY.high), 0.032, HULL, 5)
      if (i < GANGWAY.bays)
        model.rod(
          at(share, side, -0.06),
          at((i + 1) / GANGWAY.bays, side, GANGWAY.high),
          0.024,
          HULL,
          4,
        )
    }
  }
  // Narrow strips, so that nobody slips.
  for (let i = 1; i < 26; i++)
    model.rod(at(i / 26, -0.94, 0.012), at(i / 26, 0.94, 0.012), 0.018, GREY, 4)
  model.box([right, shore - paved / 2, -0.3], [2.4, paved, 0.38], PAVING)
  model.box([right, shore + 0.35, -1.6], [2.6, 0.9, 1.68], PAVING)
  // Two posts with a low gate. Walkers go through, and the motorcycle stays on the bank.
  const gate = shore - 0.5
  for (const side of [-1, 1]) model.box([right + side * 0.98, gate, 0], [0.12, 0.12, 1.35], RUST)
  for (const up of [0.95, 0.2])
    model.box([right, gate, up], [1.84, 0.045, 0.05], RUST, { floor: true })
  for (let i = 1; i < 12; i++)
    model.box([right - 0.92 + i * 0.153, gate, 0.2], [0.025, 0.025, 0.76], RUST)
  return blockOf(model, [right - 1.2, gate - 0.15, right + 1.2, gate + 0.15], -0.5, 1.35)
}

/** The blue board of the river taxi beside the way down, as in the photo. It looks at the street. */
function addBoard(model: Shaper, { signs }: ModelParts, right: number, front: number): Solid {
  const [wide, low] = [3.1, 2.1]
  const high = wide / SIGN.shape + 0.6
  for (const side of [-1, 1])
    model.box([right + side * (wide / 2 + 0.07), front, -0.3], [0.13, 0.13, low + high + 0.5], RUST)
  model.box([right, front, low], [wide, 0.07, high], smooth(BOARD), { floor: true })
  model.box([right, front, low + high - 0.32], [wide + 0.02, 0.09, 0.32], WHITE, { floor: true })
  const wall = new Facade(
    model,
    [right + wide / 2, front - 0.035],
    [right - wide / 2, front - 0.035],
  )
  wall.sign(signs, {
    ...{ along: wide / 2, up: low + 0.14, out: -0.02, wide: wide * 0.96 },
    ...{ picture: RIVER_TAXI_SIGN, board: BOARD, writing: '#f4f6f4' },
  })
  return blockOf(
    model,
    [right - wide / 2, front - 0.1, right + wide / 2, front + 0.1],
    -0.5,
    low + high,
  )
}
