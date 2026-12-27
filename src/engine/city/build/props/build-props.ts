import { LAMP_COLOUR } from '@/config/facade.ts'
import { GOODS } from '@/config/goods.ts'
import { BOOK_COVERS, FURNITURE } from '@/config/street-life.ts'
import { BADGES } from '@/content/shop-signs.ts'
import type { Tree } from '@/engine/world/planting.ts'
import { seededRandom } from '@/shared/random.ts'
import { pickFrom, shade } from '../kit/wall-frame.ts'
import type { Ring } from '../lathe.ts'
import { rgb, type Rgb } from '../mesh-writer.ts'
import type { Prop, PropKind } from './lay-out-props.ts'
import { PropFrame, type PropKit } from './prop-frame.ts'

type Random = () => number
type Builder = (frame: PropFrame, random: Random, colours: readonly Rgb[]) => void

const WOOD = rgb('#6d4a30')
const DARK_WOOD = rgb('#3f2a1e')
const PALE_WOOD = rgb('#a9855a')
const BRASS = rgb('#c9963f')
const STEEL = rgb('#b4b6b4')
const SACK = rgb('#b9a27a')
const TEA = rgb('#8a3216')
const GLASS = rgb('#d5dcd6')
const CARD = rgb('#b08f62')
const grain = { finish: 'wood' } as const

/** A small glass with a waist, as every Iraqi drinks tea from. */
const ISTIKAN: readonly Ring[] = [
  [0, 0.018],
  [0.025, 0.026],
  [0.045, 0.021],
  [0.085, 0.03],
  [0.085, 0],
]
const SAUCER: readonly Ring[] = [
  [0, 0.03],
  [0.012, 0.058],
  [0.012, 0],
]

function tea(frame: PropFrame, right: number, front: number, up: number): void {
  frame.round(right, front, up, SAUCER, GLASS, { sides: 8 })
  frame.round(right, front, up + 0.012, ISTIKAN, TEA, { sides: 8, surface: 'metal' })
}

function chair(frame: PropFrame): void {
  for (const x of [-0.17, 0.17])
    for (const y of [-0.17, 0.17]) frame.box(x, y, 0, [0.035, 0.035, 0.45], DARK_WOOD)
  frame.box(0, 0, 0.44, [0.4, 0.4, 0.04], WOOD, grain)
  for (const x of [-0.17, 0.17]) frame.box(x, -0.185, 0.48, [0.035, 0.03, 0.42], DARK_WOOD)
  for (const up of [0.62, 0.76, 0.87]) frame.box(0, -0.185, up, [0.38, 0.025, 0.055], WOOD)
}

function table(
  frame: PropFrame,
  [length, depth, height]: readonly [number, number, number],
  colour: Rgb,
): void {
  frame.box(0, 0, height - 0.05, [length, depth, 0.05], colour, grain)
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      frame.box(
        (x * (length - 0.1)) / 2,
        (y * (depth - 0.1)) / 2,
        0,
        [0.05, 0.05, height - 0.05],
        shade(colour, 0.7),
      )
}

/** Books lying in rows with their covers up. Some rows are stacks. */
function bookRows(
  frame: PropFrame,
  random: Random,
  { length, depth, up }: { length: number; depth: number; up: number },
): void {
  const columns = Math.floor(length / 0.2)
  const rows = Math.floor(depth / 0.27)
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      if (random() < 0.05) continue
      const thick = random() < 0.24 ? 0.07 + random() * 0.13 : 0.02 + random() * 0.025
      const cover = rgb(pickFrom(BOOK_COVERS, random))
      frame.box(
        ((column + 0.5) / columns - 0.5) * length + (random() - 0.5) * 0.02,
        ((row + 0.5) / rows - 0.5) * depth + (random() - 0.5) * 0.02,
        up,
        [0.15 + random() * 0.02, 0.21 + random() * 0.025, thick],
        cover,
        {
          finish: 'book',
          picture: Math.min(0.999, random()),
          accent: random() < 0.5 ? rgb('#efe3c4') : rgb('#d9b04a'),
          spin: (random() - 0.5) * 0.12,
        },
      )
    }
}

/** A round heap in a box or a sack. */
const heap = (radius: number, height: number): Ring[] => [
  [0, radius],
  [height * 0.55, radius * 0.72],
  [height * 0.9, radius * 0.3],
  [height, 0],
]

const BUILDERS: Readonly<Record<PropKind, Builder>> = {
  cafe(frame, random) {
    frame.round(
      0,
      0,
      0,
      [
        [0, 0.21],
        [0.025, 0.2],
        [0.04, 0.03],
        [0.69, 0.03],
      ],
      DARK_WOOD,
    )
    frame.round(
      0,
      0,
      0.69,
      [
        [0, 0.02],
        [0, 0.34],
        [0.03, 0.35],
        [0.03, 0],
      ],
      WOOD,
      { sides: 16 },
    )
    const glasses = 1 + Math.floor(random() * 3)
    for (let i = 0; i < glasses; i++) {
      const angle = random() * 7
      tea(frame, Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0.72)
    }
    chair(frame.at(-0.74, 0, 0, Math.PI / 2 + (random() - 0.5) * 0.5))
    chair(frame.at(0.74, 0, 0, -Math.PI / 2 + (random() - 0.5) * 0.5))
  },
  crates(frame, random, colours) {
    for (const x of [-0.33, 0.33]) {
      const count = 2 + Math.floor(random() * 2)
      for (let i = 0; i < count; i++) {
        const colour = random() < 0.4 ? CARD : pickFrom(colours, random)
        frame.box(x, (random() - 0.5) * 0.06, i * 0.32, [0.56, 0.44, 0.3], colour, {
          spin: (random() - 0.5) * 0.12,
        })
      }
    }
  },
  fruit(frame, random, colours) {
    // Two steps of boxes, tilted towards the street.
    for (const [row, front, up] of [
      [0, 0.24, 0.32],
      [1, -0.22, 0.58],
    ] as const) {
      frame.box(0, front, 0, [1.66, 0.42, up], shade(PALE_WOOD, 0.7), { finish: 'slats' })
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.41
        const colour = colours[(i + row * 3 + Math.floor(random() * 2)) % colours.length] ?? SACK
        frame.box(x, front, up, [0.39, 0.4, 0.13], PALE_WOOD, { finish: 'slats' })
        for (let k = 0; k < 9; k++) {
          const [a, b] = [((k % 3) - 1) * 0.115, (Math.floor(k / 3) - 1) * 0.115]
          const lift = up + 0.09 + random() * 0.03 + (k === 4 ? 0.05 : 0)
          const ball: Ring[] = [
            [0, 0.03],
            [0.03, 0.058],
            [0.07, 0.056],
            [0.105, 0.025],
            [0.11, 0],
          ]
          frame.round(x + a, front + b, lift, ball, shade(colour, 0.88 + random() * 0.24), {
            sides: 7,
          })
        }
      }
    }
  },
  sacks(frame, random, colours) {
    for (let i = 0; i < 3; i++) {
      const [x, y] = [(i - 1) * 0.56, (random() - 0.5) * 0.06]
      const tall = 0.42 + random() * 0.1
      frame.round(
        x,
        y,
        0,
        [
          [0, 0.2],
          [0.1, 0.25],
          [tall * 0.8, 0.25],
          [tall - 0.05, 0.27],
          [tall, 0.26],
          [tall, 0.2],
        ],
        SACK,
      )
      frame.round(x, y, tall - 0.03, heap(0.23, 0.18), colours[i % colours.length] ?? SACK)
    }
  },
  rack(frame, random, colours) {
    for (const x of [-0.76, 0.76]) {
      frame.box(x, 0, 0, [0.03, 0.03, 1.6], STEEL)
      frame.box(x, 0, 0, [0.03, 0.44, 0.03], STEEL)
    }
    frame.box(0, 0, 1.57, [1.55, 0.03, 0.03], STEEL)
    for (let i = 0; i < 15; i++) {
      const long = 0.72 + random() * 0.45
      const cloth = shade(pickFrom(colours, random), 0.8 + random() * 0.4)
      frame.box((i - 7) * 0.097, (random() - 0.5) * 0.03, 1.55 - long, [0.05, 0.42, long], cloth)
    }
  },
  shoes(frame, random, colours) {
    for (let step = 0; step < 3; step++) {
      const [front, up] = [0.16 - step * 0.15, 0.3 + step * 0.3]
      frame.box(0, front, up - 0.03, [1.26, 0.18, 0.03], PALE_WOOD, grain)
      for (let i = 0; i < 6; i++)
        for (const foot of [-0.045, 0.045]) {
          const x = (i - 2.5) * 0.205 + foot
          const leather = colours[(i + step) % colours.length] ?? WOOD
          frame.box(x, front, up, [0.07, 0.17, 0.045], shade(leather, 0.8 + random() * 0.3))
          frame.box(x, front - 0.045, up + 0.04, [0.066, 0.075, 0.05], leather)
        }
    }
    for (const x of [-0.6, 0.6])
      frame.box(x, 0, 0, [0.04, 0.44, 0.95], shade(PALE_WOOD, 0.8), grain)
  },
  trays(frame, random, colours) {
    table(frame, [1.45, 0.6, 0.82], PALE_WOOD)
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.47
      frame.round(
        x,
        0,
        0.82,
        [
          [0, 0.2],
          [0.03, 0.225],
          [0.03, 0.2],
        ],
        BRASS,
        { sides: 16, surface: 'metal' },
      )
      const colour = colours[(i + Math.floor(random() * 2)) % colours.length] ?? SACK
      frame.round(x, 0, 0.84, heap(0.2, 0.13), colour, { sides: 12 })
    }
  },
  rolls(frame, random, colours) {
    for (let i = 0; i < 8; i++) {
      const cloth = shade(colours[i % colours.length] ?? SACK, 0.85 + random() * 0.3)
      const tall = 1.15 + random() * 0.3
      const outline: Ring[] = [
        [0, 0.06],
        [tall, 0.062],
        [tall, 0],
      ]
      frame.round((i - 3.5) * 0.14, i % 2 ? 0.07 : -0.07, 0, outline, cloth, { sides: 8 })
    }
  },
  pots(frame, random, colours) {
    for (let i = 0; i < 5; i++) {
      const size = 0.65 + random() * 0.5
      const jug: Ring[] = [
        [0, 0.1],
        [0.06, 0.15],
        [0.2, 0.19],
        [0.32, 0.12],
        [0.42, 0.06],
        [0.52, 0.09],
        [0.52, 0.05],
      ]
      frame.round(
        (i - 2) * 0.36,
        i % 2 ? 0.12 : -0.12,
        0,
        jug.map(([up, r]) => [up * size, r * size]),
        colours[i % colours.length] ?? BRASS,
        { sides: 12, surface: 'metal' },
      )
    }
  },
  flowers(frame, random, colours) {
    for (let i = 0; i < 6; i++) {
      const [x, y] = [((i % 3) - 1) * 0.44, i < 3 ? 0.18 : -0.17]
      const lift = i < 3 ? 0 : 0.2
      if (lift) frame.box(x, y, 0, [0.42, 0.3, lift], PALE_WOOD, { finish: 'slats' })
      frame.round(
        x,
        y,
        lift,
        [
          [0, 0.1],
          [0.28, 0.14],
          [0.28, 0.1],
        ],
        STEEL,
        { surface: 'metal' },
      )
      frame.round(
        x,
        y,
        lift + 0.24,
        [
          [0, 0.1],
          [0.12, 0.2],
          [0.22, 0.17],
          [0.25, 0],
        ],
        rgb('#53683a'),
      )
      for (let k = 0; k < 9; k++) {
        const [angle, away] = [k * 2.4, 0.04 + random() * 0.12]
        const blossom: Ring[] = [
          [0, 0.01],
          [0.03, 0.04],
          [0.06, 0.03],
          [0.07, 0],
        ]
        frame.round(
          x + Math.cos(angle) * away,
          y + Math.sin(angle) * away,
          lift + 0.42 + random() * 0.06,
          blossom,
          colours[(i + (k % 2)) % colours.length] ?? SACK,
          { sides: 6 },
        )
      }
    }
  },
  books(frame, random) {
    table(frame, [2.26, 0.92, 0.76], WOOD)
    // A cloth hangs down at the front.
    const cloth = rgb(pickFrom(['#6b2320', '#1f4a48', '#2a3b5c', '#7a6038'], random))
    frame.box(0, 0.45, 0.16, [2.26, 0.02, 0.6], cloth)
    bookRows(frame, random, { length: 2.2, depth: 0.86, up: 0.76 })
    // Upright books at the back.
    for (let x = -1.05; x < 1.05;) {
      const thick = 0.022 + random() * 0.03
      const tall = 0.19 + random() * 0.07
      frame.box(x, -0.36, 0.78, [thick, 0.16, tall], rgb(pickFrom(BOOK_COVERS, random)))
      x += thick + 0.003
    }
  },
  cloth(frame, random) {
    frame.box(0, 0, 0, [2.6, 1.3, 0.015], rgb(pickFrom(['#6d6454', '#4f5a5c', '#7d5a42'], random)))
    bookRows(frame, random, { length: 2.45, depth: 1.18, up: 0.015 })
  },
  tea(frame, random) {
    frame.box(0, 0, 0.12, [1.44, 0.62, 0.68], rgb('#7a2f26'))
    frame.box(0, 0.32, 0.2, [1.3, 0.015, 0.5], rgb('#8f3b2e'), { finish: 'slats' })
    frame.box(0, 0, 0.8, [1.5, 0.7, 0.04], STEEL)
    for (const x of [-0.6, 0.6])
      frame.round(
        x,
        0,
        0,
        [
          [0, 0.03],
          [0.12, 0.05],
        ],
        DARK_WOOD,
        { sides: 6 },
      )
    // A brass samovar, and black kettles that keep warm.
    frame.round(
      -0.45,
      -0.08,
      0.84,
      [
        [0, 0.1],
        [0.05, 0.07],
        [0.09, 0.13],
        [0.28, 0.16],
        [0.38, 0.1],
        [0.42, 0.05],
        [0.46, 0.07],
        [0.54, 0.05],
        [0.56, 0],
      ],
      BRASS,
      { sides: 14, surface: 'metal' },
    )
    frame.box(-0.45, 0.1, 0.96, [0.03, 0.1, 0.03], BRASS)
    for (const x of [-0.12, 0.1]) {
      frame.round(
        x,
        -0.12,
        0.84,
        [
          [0, 0.09],
          [0.1, 0.1],
          [0.16, 0.06],
          [0.18, 0.02],
          [0.21, 0.02],
          [0.21, 0],
        ],
        rgb('#26282c'),
        { surface: 'metal' },
      )
      frame.box(x, 0.0, 0.94, [0.025, 0.09, 0.03], rgb('#26282c'), { lean: -0.05 })
    }
    for (let i = 0; i < 12; i++)
      tea(frame, 0.02 + (i % 6) * 0.13, 0.13 + Math.floor(i / 6) * 0.13, 0.84)
    // A word that everybody understands, on two posts.
    for (const x of [-0.72, 0.72]) frame.box(x, -0.3, 0.84, [0.03, 0.03, 0.56], DARK_WOOD)
    const word = BADGES.indexOf('چاي')
    frame.box(0.42, -0.3, 0.98, [0.4, 0.03, 0.4], rgb('#8c1f1a'), {
      finish: 'badge',
      picture: word,
      accent: rgb('#fbeccb'),
    })
    frame.box(-0.72, -0.3, 1.4, [0.1, 0.1, 0.13 - random() * 0.01], rgb(LAMP_COLOUR), {
      finish: 'glow',
    })
  },
  planter(frame) {
    const white = rgb(FURNITURE.planter)
    frame.round(
      0,
      0,
      0,
      [
        [0, 0.3],
        [0.03, 0.33],
        [0.72, 0.36],
        [0.74, 0.35],
        [0.74, 0.29],
        [0.66, 0.28],
        [0.66, 0],
      ],
      white,
      { sides: 18 },
    )
    const slats = { finish: 'slats' } as const
    for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const side = frame.at(0, 0, 0, angle)
      side.box(0, 0.335, 0.07, [0.26, 0.05, 0.6], rgb(FURNITURE.slats), slats)
    }
  },
  bench(frame) {
    const stone = rgb(FURNITURE.bench)
    for (const x of [-0.55, 0.55]) frame.box(x, 0, 0, [0.22, 0.38, 0.36], shade(stone, 0.92))
    frame.box(0, 0, 0.36, [1.5, 0.45, 0.09], stone)
  },
  bin(frame) {
    const wood = rgb(FURNITURE.slats)
    frame.round(
      0,
      0,
      0.03,
      [
        [0, 0.17],
        [0.72, 0.17],
        [0.74, 0.14],
      ],
      rgb('#33322f'),
    )
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2
      frame
        .at(Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0, -angle + Math.PI / 2)
        .box(0, 0, 0.02, [0.085, 0.025, 0.74], shade(wood, 0.9 + (i % 3) * 0.08))
    }
  },
}

export function buildProps(props: readonly Prop[], kit: PropKit): void {
  for (const { kind, x, y, up, turn, seed, trade } of props) {
    const random = seededRandom(Math.floor(seed * 1e9))
    BUILDERS[kind](new PropFrame(kit, x, y, up, turn), random, GOODS[trade].colours.map(rgb))
  }
}

/** A small round bush in every planter. Its trunk is hidden in the earth. */
export const bushesOf = (props: readonly Prop[]): Tree[] =>
  props
    .filter(({ kind }) => kind === 'planter')
    .map(({ x, y, seed }) => ({ x, y, radius: 0.44 + seed * 0.1, palm: false, turn: seed * 6 }))
