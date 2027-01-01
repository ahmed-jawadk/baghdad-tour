import { person } from '../body.ts'
import { Clay, type Box } from '../clay.ts'
import {
  ball,
  bar,
  beyond,
  both,
  crumple,
  curve,
  drape,
  dress,
  either,
  onto,
  seam,
  type Region,
} from '../cloth.ts'
import { addHair, closeMouth, drawEyes, Head } from '../head.ts'
import { reshaped } from '../parts.ts'
import { Pose } from '../pose.ts'
import { add, mix, scale, sub, type Vec } from '../vector.ts'

export const RUSAFI_BODY = {
  'macrodetails/caucasian-male-young': 0.55,
  'macrodetails/caucasian-male-old': 0.45,
  'macrodetails/universal-male-young-averagemuscle-averageweight': 0.35,
  'macrodetails/universal-male-young-averagemuscle-maxweight': 0.65,
  'head/head-fat-incr': 0.35,
  'head/head-round': 0.5,
  'nose/nose-scale-horiz-incr': 0.5,
  'nose/nose-scale-vert-incr': 0.3,
  'mouth/mouth-scale-horiz-incr': 0.3,
  'eyebrows/eyebrows-trans-down': 0.4,
  'armslegs/r-hand-scale-incr': 0.7,
  'armslegs/l-hand-scale-incr': 0.7,
  'armslegs/r-hand-fingers-diameter-incr': 0.6,
  'armslegs/l-hand-fingers-diameter-incr': 0.6,
} as const

const WHOLE: Box = [
  [-0.56, -0.02, -0.36],
  [0.56, 1.84, 0.46],
]

/** The hem of his jacket, and where his waistcoat ends. Metres above the plinth. */
const HEM = 0.78
const WAIST = 1.0

/**
 * معروف الرصافي after the statue of إسماعيل فتاح الترك: a stout man in a suit with waistcoat. One fist hangs down and
 * the other hand holds the edge of his open jacket. Metres for a man of 1.75 m.
 */
export function rusafi(cell: number, box: Box = WHOLE): Clay {
  const pose = standing()
  const clay = new Clay(...box, cell).cast(pose.skin())
  const head = new Head(pose)
  closeMouth(clay, head, pose)
  const at = (bone: string): Vec => pose.at(bone)
  const soft = clay.under(0.03)
  const throat = at('neck02')
  addTrousers(clay, pose)

  const cuff = (side: 'L' | 'R'): Region => {
    const [elbow, wrist] = [at(`lowerarm01.${side}`), at(`wrist.${side}`)]
    const hand = ball(at(`finger3-1.${side}`), [0.2, 0.2, 0.2])
    return both(beyond(mix(elbow, wrist, 0.9), sub(wrist, elbow)), hand)
  }
  // The hand in front of his chest is free, but not the waistcoat behind it.
  const hands = either(
    both(
      cuff('R'),
      bar([
        [...at('wrist.R'), 0.085],
        [...at('finger3-3.R'), 0.085],
      ]),
    ),
    both(cuff('L'), (_, __, z) => 0.215 - z),
  )
  const skull = ball(head.place(0, 0, -0.06), [0.14, 0.17, 0.16])
  const clothed = both(
    beyond(add(throat, [0, 0.005, 0]), [0, -1, 0]),
    (x, y, z) => -hands(x, y, z),
    (x, y, z) => -skull(x, y, z),
  )
  const sleeves = either(sleeve(pose, 'L'), sleeve(pose, 'R'))
  const noSleeves: Region = (x, y, z) => -sleeves(x, y, z)

  // Shirt and waistcoat. Its lower edge has two points.
  dress(clay, soft, 0.008, clothed)
  const vest: Region = (x, y, z) => {
    const points = 0.035 * (1 - Math.abs(Math.abs(x) - 0.035) / 0.05)
    return Math.max(WAIST - points - y, y - 1.43, z - 0.24)
  }
  dress(clay, soft, 0.02, both(clothed, vest, noSleeves))
  // A stiff collar that stands around his neck, lower in front.
  const stand = both(
    beyond(add(throat, [0, 0.026, 0]), [0, -1, -0.35]),
    beyond(add(throat, [0, -0.04, 0]), [0, 1, 0.35]),
    bar([
      [throat[0], throat[1] - 0.05, throat[2], 0.11],
      [throat[0], throat[1] + 0.05, throat[2], 0.11],
    ]),
  )
  dress(clay, clay.under(0.01), 0.01, stand)
  clay.settle()
  addShirt(clay, throat)

  // The jacket hangs from his shoulders past his belly.
  const form = clay.copy()
  const chest = bar([
    [0.11, 1.33, at('spine02')[2], 0.125],
    [0.12, 1.15, 0.02, 0.145],
  ])
  const arm = bar([
    [...at('lowerarm01.L'), 0.07],
    [...at('finger3-3.L'), 0.09],
  ])
  // Without his arms, because nothing hangs down from them.
  form.work((d, x, y, z) =>
    Math.max(
      Math.min(d, chest(Math.max(0.11, Math.abs(x)), y, z)),
      -arm(x, y, z),
      y < 1.35 ? Math.abs(x) - 0.245 : -1,
    ),
  )
  drape(form, 1.3, 0.05)
  form.work((d, x, y, z) => Math.min(d, sleeves(x, y, z)))
  const under = form.under(0.016)
  const opening: Region = (x, y, z) => Math.max(Math.abs(x) - edge(y), -z)
  const jacket = both(
    clothed,
    (x, y, z) => (sleeves(x, y, z) < 0.025 ? -1 : HEM - y),
    (x, y, z) => -opening(x, y, z),
  )
  dress(clay, under, 0.013, jacket, 0.002)
  dress(clay, under, 0.022, both(jacket, lapels, noSleeves))
  addSuitDetails(clay, pose)
  addFolds(clay, pose, sleeves)
  addHair(clay, head, {
    ...{ line: 0.07, end: 0.075, thick: 0.0095, strands: 19, deep: 0.0014, full: 0, ears: false },
  })
  drawEyes(clay, head, 0.85)
  return clay
}

/** His body without clothes, already in its pose. */
function standing(): Pose {
  const body = person(RUSAFI_BODY)
  const skin = Array.from(body.quads, (corner) => body.corners[corner * 3 + 1] ?? 0)
  const low = skin.reduce((least, y) => Math.min(least, y), Infinity)
  const size = 1.77 / (skin.reduce((most, y) => Math.max(most, y), -Infinity) - low)
  const hip = ((body.bones.find(({ name }) => name === 'upperleg01.L')?.head[1] ?? 0) - low) * size
  const man = reshaped(body, ([x, y, z]): Vec => {
    const high = (y - low) * size
    // His legs are a little short, so they stand straight when the feet come together.
    return [x * size * 1.04, Math.min(high, hip) * 0.97 + Math.max(0, high - hip), z * size]
  })
  const pose = new Pose(man)
  pose.leg('R', [-0.13, 0.055, 0.01], [-0.1, 0, 1]).foot('R', [-0.28, 0, 1], [0, -1, 0])
  pose.leg('L', [0.13, 0.055, -0.03], [0.1, 0, 1]).foot('L', [0.3, 0, 1], [0, -1, 0])
  // He looks over the street, a little up and to his right.
  const neck = ['neck01', 'neck02', 'neck03', 'head']
  pose.bend(neck, [0, 1, 0], -16).bend(neck, [1, 0, 0], -5)
  pose.arm('R', [-0.42, 0.85, 0.07], [-0.6, 0, -1], 0.2)
  pose.hand('R', [-0.08, -1, 0.14], [1, -0.1, 0.1])
  pose.arm('L', [0.16, 1.22, 0.275], [1, -0.4, -0.1], 0.2)
  pose.hand('L', [-0.97, 0.12, 0.05], [0, -0.25, -1])
  for (const finger of [2, 3, 4, 5]) {
    pose.finger('R', finger, [66, 88, 56])
    pose.finger('L', finger, [56, 76, 46])
  }
  // The thumb lies over the closed fingers.
  pose
    .aim(['finger1-1.R'], [0.4, -0.85, 0.3])
    .aim(['finger1-2.R', 'finger1-3.R'], [0.42, -1, -0.12])
  return pose.finger('L', 1, [20, 24, 18])
}

function addTrousers(clay: Clay, pose: Pose): void {
  const leg = (side: 'L' | 'R'): Region => {
    const [hip, knee, foot] = (['upperleg01', 'lowerleg01', 'foot'] as const).map((bone) =>
      pose.at(`${bone}.${side}`),
    ) as [Vec, Vec, Vec]
    return bar(
      // A soft curve, because wide cloth does not show where the knee is.
      curve([
        [hip[0] * 0.8, hip[1] + 0.06, hip[2] + 0.01],
        [hip[0] * 0.92, hip[1] - 0.14, hip[2] + 0.01],
        [knee[0], knee[1], (knee[2] + foot[2]) / 2],
        [foot[0], 0.2, foot[2] + 0.005],
        [foot[0], 0.095, foot[2] + 0.015],
      ]).map((p) => [...p, 0.092 + 0.034 * Math.min(1, Math.max(0, (p[1] - 0.25) / 0.6))] as const),
    )
  }
  const shoe = (side: 'L' | 'R', way: Vec): Region => {
    const foot = pose.at(`foot.${side}`)
    const toe = add(foot, scale(way, 0.18))
    return bar([
      [foot[0], 0.05, foot[2] - 0.01, 0.05],
      [(foot[0] + toe[0]) / 2, 0.046, (foot[2] + toe[2]) / 2, 0.052],
      [toe[0], 0.036, toe[2], 0.04],
    ])
  }
  // His feet are in his shoes, so nothing of the skin is left below the ankles.
  clay.work((d, _, y) => Math.max(d, 0.12 - y))
  const cloth = either(leg('R'), leg('L'))
  const shoes = either(shoe('R', [-0.27, 0, 0.96]), shoe('L', [0.29, 0, 0.96]))
  const above = (high: number): Region => beyond([0, high, 0], [0, 1, 0])
  clay.join(
    clay.empty().work((_, x, y, z) => both(cloth, above(0.03))(x, y, z)),
    0.012,
  )
  clay.join(
    clay.empty().work((_, x, y, z) => both(shoes, above(0))(x, y, z)),
    0.006,
  )
  // Cloth goes straight across from his belly to both legs, and does not follow the body below it.
  clay.soften(0.045, (x, y, z) => {
    const away = Math.max(Math.abs(x) - 0.13, Math.abs(y - 0.88) - 0.09, 0.02 - z)
    return Math.min(1, Math.max(0, 1 - away / 0.05))
  })
}

function sleeve(pose: Pose, side: 'L' | 'R'): Region {
  const [shoulder, elbow, wrist] = (['upperarm01', 'lowerarm01', 'wrist'] as const).map((bone) =>
    pose.at(`${bone}.${side}`),
  ) as [Vec, Vec, Vec]
  return bar([
    [...shoulder, 0.066],
    [...mix(shoulder, elbow, 0.5), 0.064],
    [...elbow, 0.06],
    [...mix(elbow, wrist, 0.5), 0.052],
    [...wrist, 0.035],
  ])
}

/** Half of the open front: narrow at his chest, and cut away in a curve below his belly. */
function edge(y: number): number {
  const low = Math.max(0, 1.05 - y)
  return 0.07 + 0.16 * Math.max(0, y - 1.3) + 1.15 * low * low + 0.1 * low
}

/** The lapels lie on the jacket as a second layer. Above the notch they become its collar. */
const lapels: Region = (x, y, z) => {
  const out = Math.abs(x) - edge(y)
  const wide = y < 1.355 ? 0.078 * Math.min(1, Math.max(0, (y - 1.1) / 0.22)) : 0.05
  const notch = Math.abs(y - 1.36) < 0.009 ? 0.028 - out : 1
  return Math.max(out - wide, 1.1 - y, y - 1.48, -z, -notch)
}

/** A small tie, and the buttons of the waistcoat. */
function addShirt(clay: Clay, throat: Vec): void {
  const front = onto(clay, [[throat[0], throat[1] - 0.04, 0.4]], [0, 0, -1])[0] ?? throat
  const tie = either(
    ball(add(front, [-0.026, 0, 0.004]), [0.026, 0.016, 0.012]),
    ball(add(front, [0.026, 0, 0.004]), [0.026, 0.016, 0.012]),
    ball(add(front, [0, 0, 0.008]), [0.011, 0.012, 0.011]),
  )
  clay.work(
    (d, x, y, z) => Math.min(d, tie(x, y, z)),
    sub(throat, [0.2, 0.2, 0.2]),
    add(throat, [0.2, 0.15, 0.25]),
  )
  seam(
    clay,
    onto(
      clay,
      curve([
        [0, 1.38, 0.44],
        [0, 1.2, 0.44],
        [0, WAIST, 0.44],
      ]),
      [0, 0, -1],
    ),
    0.008,
    0.004,
  )
  for (const high of [1.34, 1.27, 1.2, 1.13, 1.06]) {
    const [spot] = onto(clay, [[0.014, high, 0.44]], [0, 0, -1])
    if (!spot) continue
    const button = ball(spot, [0.0085, 0.0085, 0.007])
    clay.work(
      (d, x, y, z) => Math.min(d, button(x, y, z)),
      sub(spot, [0.03, 0.03, 0.03]),
      add(spot, [0.03, 0.03, 0.03]),
    )
  }
}

/** Pocket flaps, the edges of the jacket, folds at the elbow and creases in the trousers. */
function addSuitDetails(clay: Clay, pose: Pose): void {
  const draw = (
    points: readonly (readonly [number, number])[],
    wide: number,
    high: number,
  ): void => {
    const line = curve(points.map(([x, y]): Vec => [x, y, 0.45]))
    seam(clay, onto(clay, line, [0, 0, -1]), wide, high)
  }
  for (const side of [-1, 1]) {
    draw(
      [1.05, 0.98, 0.9, 0.82].map((y) => [side * (edge(y) + 0.008), y] as const),
      ...([0.01, 0.004] as const),
    )
    draw(
      [
        [side * 0.145, 0.935],
        [side * 0.19, 0.942],
        [side * 0.235, 0.955],
      ],
      0.014,
      0.007,
    )
    draw(
      [
        [side * 0.145, 0.912],
        [side * 0.19, 0.919],
        [side * 0.235, 0.932],
      ],
      0.009,
      -0.005,
    )
    const [hip, knee, foot] = (['upperleg01', 'lowerleg01', 'foot'] as const).map((bone) =>
      pose.at(`${bone}.${side > 0 ? 'L' : 'R'}`),
    ) as [Vec, Vec, Vec]
    draw(
      [
        [hip[0] * 0.9, hip[1]],
        [knee[0], knee[1]],
        [foot[0], 0.14],
      ],
      0.02,
      0.009,
    )
    // Cloth gathers above the shoes.
    for (const [y, x] of [[0.17, 0.02]] as const)
      draw(
        [
          [foot[0] + x - 0.07, y + 0.035],
          [foot[0] + x, y],
          [foot[0] + x + 0.06, y + 0.03],
        ],
        0.04,
        0.006,
      )
  }
  const [elbow, wrist] = [pose.at('lowerarm01.L'), pose.at('wrist.L')]
  for (const share of [0.15, 0.36]) {
    const [x, y] = mix(elbow, wrist, share)
    draw(
      [
        [x + 0.025, y + 0.05],
        [x - 0.008, y],
        [x + 0.02, y - 0.05],
      ],
      0.026,
      0.009,
    )
  }
}

/** His suit is worn: soft folds in the wide trousers, and sharper ones where the arms bend and the jacket is held. */
function addFolds(clay: Clay, pose: Pose, sleeves: Region): void {
  const below = HEM - 0.01
  crumple(clay, {
    region: (_, y) => Math.max(y - below, 0.1 - y),
    ...({ way: [0.06, 1, 0], every: 0.055, long: 0.5, deep: 0.006 } as const),
  })
  for (const side of ['L', 'R'] as const) {
    const [shoulder, elbow, wrist] = (['upperarm01', 'lowerarm01', 'wrist'] as const).map((bone) =>
      pose.at(`${bone}.${side}`),
    ) as [Vec, Vec, Vec]
    const own = bar([
      [...mix(shoulder, elbow, 0.35), 0.1],
      [...elbow, 0.1],
      [...mix(elbow, wrist, 0.8), 0.09],
    ])
    const around = sub(wrist, shoulder)
    // Folds run slanted around a sleeve, and never straight along it.
    crumple(clay, {
      region: both(own, (x, y, z) => sleeves(x, y, z) - 0.03),
      way: [around[1] - around[0] * 0.5, -around[0] - around[1] * 0.5, 0.3],
      ...({ every: 0.045, long: 0.14, deep: 0.0065 } as const),
    })
  }
  // The jacket, pulled towards the hand that holds it.
  crumple(clay, {
    region: both(
      (x, y) => Math.max(y - 1.38, HEM + 0.02 - y, 0.1 + 0.1 * Math.max(0, 1 - y) - Math.abs(x)),
      (x, y, z) => 0.03 - sleeves(x, y, z),
    ),
    ...({ way: [0.45, -1, 0], every: 0.075, long: 0.32, deep: 0.0055 } as const),
  })
}
