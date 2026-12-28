import type { Ring } from '@/engine/city/build/lathe.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { bronze, polished, smooth, stone, tiles, type Stuff } from '../kit/stuff.ts'
import { extentOf, outlineOf, roundOf, type ModelBuilder } from '../model.ts'
import { bent, egg, limb, moved, robe, type Shape } from '../sculpt/shapes.ts'
import { skinOf } from '../sculpt/skin.ts'
import { rgb } from '@/engine/city/build/mesh-writer.ts'

/** Mohammed Ghani Hikmat, 1971. The jars have turned green, and the woman is darker. */
const JAR: Stuff = { ...bronze, colour: rgb('#3f6a62') }
const WOMAN: Stuff = { ...bronze, colour: rgb('#38474a') }
const ROCK = stone('#8d8272', 0.8)
const RIM = smooth('#e9e6de')
const POOL = tiles('plain', '#3f8fc4', 0.6)
const WATER = polished('#4f7f8c')
const FALL = polished('#cfe0e4')

/** Forty jars in four rounds, as in the story: how many, and how far from the middle. */
const ROUNDS = [
  { count: 16, away: 3.05, up: 0.75 },
  { count: 12, away: 2.25, up: 1.45 },
  { count: 8, away: 1.45, up: 2.15 },
  { count: 4, away: 0.66, up: 2.75 },
] as const
const JAR_SHAPE: readonly Ring[] = [
  [0, 0.24],
  [0.12, 0.33],
  [0.38, 0.45],
  [0.6, 0.44],
  [0.78, 0.31],
  [0.84, 0.29],
  [0.9, 0.36],
  [0.95, 0.36],
  [0.95, 0.27],
  [0.8, 0.02],
]
const STANDS_ON = 3.55
/** She is drawn 1.75 m tall and stands about 3.1 m high. */
const SCALE = 1.78

export const buildKahramana: ModelBuilder = (site, { main, near, far, fine }) => {
  const ring = outlineOf(site)
  // She looks down شارع السعدون, to the north-west.
  const model = new Shaper(main, site.x, site.y, (-140 * Math.PI) / 180)
  const radius = extentOf(model.localRing(ring)).wide / 2 + 2.6
  addPool(model, radius)
  model.turned(
    [0, 0, -0.2],
    [
      [0, 3.75],
      [0.95, 3.6],
      [0.95, 0.1],
    ],
    24,
    ROCK,
  )
  // Under the jars, so that nobody sees through the pile.
  model.turned(
    [0, 0, 0.7],
    [
      [0, 2.7],
      [0.9, 2.1],
      [1.6, 1.3],
      [2.2, 0.6],
      [2.8, 0.3],
    ],
    12,
    JAR,
  )
  ROUNDS.forEach(({ count, away, up }, round) => {
    for (let i = 0; i < count; i++) {
      const angle = ((i + (round % 2) / 2) / count) * Math.PI * 2
      const place: Local = [Math.cos(angle) * away, -Math.sin(angle) * away, up]
      model.turned(place, JAR_SHAPE, 12, JAR)
    }
  })
  const stand: Local = [0, 0, STANDS_ON]
  model.turned(
    [0, 0, STANDS_ON - 0.25],
    [
      [0, 0.62],
      [0.25, 0.55],
      [0.251, 0.02],
    ],
    14,
    WOMAN,
  )
  const figure = moved(kahramana, [0, 0, 0], SCALE)
  if (fine) model.into(near).sculpture(skinOf(figure, { cell: 0.045, melt: 0.07 }), stand, WOMAN)
  model.into(far).sculpture(skinOf(figure, { cell: 0.1, melt: 0.09 }), stand, WOMAN)
  // The oil of the story is water here. It falls from her jar into the pile.
  const mouth: Local = [-0.62 * SCALE, 0.16 * SCALE, STANDS_ON + 0.98 * SCALE]
  for (const [aside, thick] of [
    [0, 0.05],
    [0.07, 0.035],
    [-0.06, 0.03],
  ] as const)
    model.rod(
      [mouth[0] + aside, mouth[1], mouth[2]],
      [mouth[0] - 0.18 + aside * 2, mouth[1], 3],
      thick,
      FALL,
      5,
      thick * 1.6,
    )
  return [roundOf(model, [0, 0], radius, -0.5, 0.7), roundOf(model, [0, 0], 3.7, 0.7, 6.5)]
}

function addPool(model: Shaper, radius: number): void {
  model.turned(
    [0, 0, -0.3],
    [
      [0, radius],
      [0.85, radius],
      [0.85, radius - 0.55],
    ],
    8,
    RIM,
    { facets: true },
  )
  // The inner side of the rim looks towards the middle.
  model.turned(
    [0, 0, 0.55],
    [
      [0, radius - 0.55],
      [-0.4, radius - 0.6],
    ],
    8,
    POOL,
    { facets: true },
  )
  model.turned(
    [0, 0, 0.32],
    [
      [0, radius - 0.5],
      [0.001, 0.02],
    ],
    24,
    WATER,
  )
}

/** Metres for a woman of 1.75 m: right, up and towards the viewer. She lifts the jar with one arm and holds it with the other. */
const kahramana: readonly Shape[] = [
  // Head with hair tied back.
  egg([0.1, 1.6, 0.05], [0.085, 0.115, 0.1]),
  egg([0.13, 1.63, -0.02], [0.105, 0.11, 0.12]),
  egg([0.2, 1.52, -0.06], [0.07, 0.12, 0.07], 0.3),
  limb([0.08, 1.6, 0.15], [0.08, 1.57, 0.165], 0.012, 0.018),
  limb([0.08, 1.5, 0.02], [0.03, 1.38, 0], 0.05, 0.065),
  // Shoulders, chest, a narrow waist and the hip on one side.
  ...bent([
    [-0.16, 1.37, 0, 0.065],
    [0.02, 1.35, 0, 0.085],
    [0.17, 1.33, 0, 0.065],
  ]),
  limb([0.01, 1.27, 0.03], [0.02, 1.08, 0.02], 0.125, 0.1),
  egg([-0.05, 1.25, 0.11], [0.06, 0.06, 0.05]),
  egg([0.08, 1.24, 0.11], [0.06, 0.06, 0.05]),
  egg([0.05, 0.95, 0], [0.165, 0.14, 0.125], 0.2),
  // The dress falls to her ankles, open on one side.
  robe([0.05, 0.92, 0], [0.02, 0.2, 0], 0.155, 0.13, { count: 9, deep: 0.022 }),
  limb([-0.02, 0.86, 0.05], [-0.05, 0.45, 0.09], 0.09, 0.062),
  limb([-0.05, 0.45, 0.09], [-0.05, 0.06, 0.05], 0.06, 0.036),
  limb([0.08, 0.3, 0], [0.09, 0.06, -0.01], 0.06, 0.036),
  limb([-0.05, 0.035, 0.05], [-0.07, 0.03, 0.17], 0.035, 0.028),
  limb([0.09, 0.035, 0], [0.13, 0.03, 0.11], 0.035, 0.028),
  // The raised arm and the arm below the jar.
  ...bent([
    [-0.17, 1.38, 0.01, 0.06],
    [-0.3, 1.63, 0.04, 0.045],
    [-0.4, 1.5, 0.12, 0.033],
    [-0.4, 1.44, 0.13, 0.036],
  ]),
  ...bent([
    [0.18, 1.34, 0.02, 0.058],
    [0.17, 1.08, 0.12, 0.045],
    [-0.12, 1.08, 0.24, 0.034],
    [-0.24, 1.12, 0.22, 0.036],
  ]),
  // The jar, tilted so that its mouth looks down.
  egg([-0.36, 1.26, 0.14], [0.15, 0.2, 0.15], -0.75),
  limb([-0.46, 1.16, 0.15], [-0.56, 1.05, 0.16], 0.075, 0.07),
  limb([-0.57, 1.04, 0.16], [-0.6, 1.01, 0.16], 0.1, 0.1),
]
