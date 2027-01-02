import type { Ring } from '@/engine/city/build/lathe.ts'
import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { bronze, polished, smooth, tiles, type Stuff } from '../kit/stuff.ts'
import { extentOf, outlineOf, placeStatue, roundOf, type ModelBuilder } from '../model.ts'

/** Mohammed Ghani Hikmat, 1971. The jars have turned green, no two quite the same, and the woman is darker. */
const JARS: readonly Stuff[] = ['#1f5356', '#25595a', '#1b4a4f', '#2a5b58', '#204f52'].map(
  (hex) => ({ ...bronze, colour: rgb(hex) }),
)
const SHADE: Stuff = { ...bronze, colour: rgb('#1d3b3a') }
const WOMAN: Stuff = { ...bronze, colour: rgb('#344a4c') }
const ROCKS = ['#85796a', '#6f665c', '#9a8a73', '#7b6a58', '#8f8577'].map((hex) => smooth(hex))
const RIM = smooth('#e9e6de')
const POOL = tiles('plain', '#6fb9d6', 0.3)
const WATER = polished('#5f97a6')
const FALL = polished('#dbe9ec')

/** Forty jars, as in the story, measured in two photos: how many, how far from the middle, how large, and their tops. */
const ROUNDS = [
  { count: 15, away: 2.52, size: 1.02, top: 1.66 },
  { count: 12, away: 1.76, size: 0.93, top: 2.24 },
  { count: 8, away: 1.06, size: 0.82, top: 2.74 },
  { count: 4, away: 0.47, size: 0.68, top: 3.08 },
  { count: 1, away: 0, size: 0.62, top: 3.14 },
] as const
/** Narrow foot, broad shoulders with two grooves, and a flat lip around the mouth. */
const JAR: readonly Ring[] = [
  [0, 0.27],
  [0.1, 0.33],
  [0.42, 0.45],
  [0.68, 0.5],
  [0.8, 0.48],
  [0.83, 0.45],
  [0.86, 0.45],
  [0.93, 0.37],
  [0.98, 0.32],
  [1.03, 0.32],
  [1.05, 0.38],
  [1.11, 0.385],
  [1.12, 0.36],
  [1.1, 0.29],
  [0.9, 0.02],
]
const JAR_HIGH = 1.12
/** The ring of rough stones that the jars stand on. */
const STONES = { radius: 3.35, high: 0.6 } as const
const STANDS_ON = 3.13
/** Where the water leaves the jar in her arms, in the metres of her file. */
const MOUTH: Local = [-0.42 * 1.88, 0.4 * 1.88, 1.13 * 1.88]

/** A number between 0 and 1 that looks random but is always the same. */
const chance = (i: number, seed: number): number => {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453
  return s - Math.floor(s)
}

export const buildKahramana: ModelBuilder = (site, parts) => {
  const ring = outlineOf(site)
  // She looks down شارع السعدون, to the north-west.
  const model = new Shaper(parts.main, site.x, site.y, (-140 * Math.PI) / 180)
  const radius = extentOf(model.localRing(ring)).wide / 2 + 2.6
  addPool(model, radius)
  addStones(model)
  // Dark bronze under the jars, so that nobody sees through the pile.
  model.turned(
    [0, 0, STONES.high - 0.1],
    [
      [0, 2.75],
      [0.55, 2.35],
      [1.15, 1.6],
      [1.7, 0.95],
      [2.2, 0.4],
      [2.3, 0.02],
    ],
    14,
    SHADE,
  )
  const near = model.into(parts.near)
  let number = 0
  for (const [round, { count, away, size, top }] of ROUNDS.entries())
    for (let i = 0; i < count; i++) {
      number++
      const angle = ((i + round * 0.37 + chance(number, 1) * 0.16) / count) * Math.PI * 2
      const large = size * (0.94 + chance(number, 2) * 0.12)
      const far = away + (chance(number, 3) - 0.5) * 0.1
      const sunk = round < 3 ? chance(number, 4) * 0.12 : 0
      const place: Local = [
        Math.cos(angle) * far,
        -Math.sin(angle) * far,
        top - sunk - JAR_HIGH * large,
      ]
      addJar(model, near, place, large, {
        turn: chance(number, 5) * Math.PI,
        stuff: JARS[number % JARS.length] ?? WOMAN,
      })
    }
  placeStatue(model, parts, 'kahramana', [0, 0, STANDS_ON], WOMAN)
  addWater(model)
  return [roundOf(model, [0, 0], radius, -0.5, 0.7), roundOf(model, [0, 0], 3.5, 0.7, 6.5)]
}

interface JarLook {
  /** Where its handles are, in radians. */
  readonly turn: number
  readonly stuff: Stuff
}

function addJar(
  model: Shaper,
  near: Shaper,
  [right, front, up]: Local,
  size: number,
  { turn, stuff }: JarLook,
): void {
  const outline = JAR.map(([high, wide]): Ring => [high * size, wide * size])
  model.turned([right, front, up], outline, 14, stuff)
  // Two small ears between its neck and its shoulder.
  for (const side of [0, Math.PI]) {
    const [c, s] = [Math.cos(turn + side), Math.sin(turn + side)]
    const on = (far: number, high: number): Local => [
      right + c * far * size,
      front + s * far * size,
      up + high * size,
    ]
    const bow = [on(0.33, 1), on(0.45, 1.01), on(0.52, 0.93), on(0.49, 0.8)]
    bow.slice(1).forEach((to, i) => near.rod(bow[i] ?? to, to, 0.042 * size, stuff, 6))
  }
}

/** Rough stones in three rows, laid without order. */
function addStones(model: Shaper): void {
  model.turned(
    [0, 0, -0.2],
    [
      [0, STONES.radius - 0.1],
      [STONES.high + 0.12, STONES.radius - 0.2],
      [STONES.high + 0.121, 0.1],
    ],
    24,
    ROCKS[1] ?? RIM,
  )
  const around = 54
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < around; i++) {
      const id = row * around + i
      const angle = ((i + row * 0.5 + chance(id, 6) * 0.5) / around) * Math.PI * 2
      const size = 0.2 + chance(id, 7) * 0.08
      const far = STONES.radius - 0.08 - row * 0.05 + (chance(id, 8) - 0.5) * 0.1
      model.turned(
        [Math.cos(angle) * far, -Math.sin(angle) * far, 0.02 + row * 0.19],
        [
          [0, size * 0.75],
          [size * 0.35, size],
          [size * 0.85, size * 0.8],
          [size * 1.1, 0.02],
        ],
        6,
        ROCKS[Math.floor(chance(id, 9) * ROCKS.length)] ?? RIM,
        { facets: true, from: chance(id, 10) * 2, sweep: Math.PI * 2 },
      )
    }
}

/** The oil of the story is water here. It leaves the jar in a bow and falls into the jars. */
function addWater(model: Shaper): void {
  const from: Local = [MOUTH[0], MOUTH[1], STANDS_ON + MOUTH[2]]
  const deep = from[2] - 1.9
  const strands = 7
  for (let i = 0; i < strands; i++) {
    const aside = (i / (strands - 1) - 0.5) * 0.24
    const thick = 0.022 + chance(i, 11) * 0.016
    const at = (t: number): Local => [
      from[0] - 0.42 * t + aside * (1 + t * 0.5) * 0.55,
      from[1] + 0.24 * t + aside * (1 + t * 0.5) * 0.85,
      from[2] - 0.03 * Math.abs(i - 3) - deep * t * t,
    ]
    for (let step = 0; step < 6; step++)
      model.rod(at(step / 6), at((step + 1) / 6), thick * (1 - step * 0.06), FALL, 4)
  }
}

function addPool(model: Shaper, radius: number): void {
  model.turned(
    [0, 0, -0.3],
    [
      [0, radius],
      [0.72, radius],
      [0.72, radius - 0.8],
    ],
    8,
    RIM,
    { facets: true },
  )
  // The inner side of the rim looks towards the middle.
  model.turned(
    [0, 0, 0.42],
    [
      [0, radius - 0.8],
      [-0.4, radius - 0.85],
    ],
    8,
    POOL,
    { facets: true },
  )
  model.turned(
    [0, 0, 0.16],
    [
      [0, radius - 0.75],
      [0.001, 0.02],
    ],
    24,
    WATER,
  )
}
