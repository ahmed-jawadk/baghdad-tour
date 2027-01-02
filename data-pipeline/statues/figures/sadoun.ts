import { person } from '../body.ts'
import { blend, Clay, type Box } from '../clay.ts'
import {
  ball,
  bar,
  beyond,
  both,
  crumple,
  curve,
  dress,
  either,
  gown,
  onto,
  seam,
  type Region,
} from '../cloth.ts'
import { addHair, closeMouth, drawEyes, Head } from '../head.ts'
import { reshaped } from '../parts.ts'
import { Pose } from '../pose.ts'
import { addTrousers, sleeve } from '../suit.ts'
import { add, cross, dot, mix, sub, unit, type Vec } from '../vector.ts'

export const SADOUN_BODY = {
  'macrodetails/caucasian-male-young': 0.5,
  'macrodetails/caucasian-male-old': 0.5,
  'macrodetails/universal-male-young-averagemuscle-averageweight': 0.85,
  'macrodetails/universal-male-young-averagemuscle-maxweight': 0.15,
  'head/head-square': 0.35,
  'nose/nose-scale-horiz-incr': 0.3,
  'nose/nose-scale-vert-incr': 0.3,
  'eyebrows/eyebrows-trans-down': 0.3,
  'armslegs/r-hand-scale-incr': 0.6,
  'armslegs/l-hand-scale-incr': 0.6,
  'armslegs/r-hand-fingers-diameter-incr': 0.5,
  'armslegs/l-hand-fingers-diameter-incr': 0.5,
} as const

const WHOLE: Box = [
  [-0.5, -0.02, -0.32],
  [0.58, 1.94, 0.44],
]

/** The hem of his coat, and where his waistcoat ends. Metres above the plinth. */
const HEM = 0.5
const WAIST = 0.99

/**
 * عبد المحسن السعدون in a long open coat and a سدارة. One hand lies on his chest, and the other holds papers at his
 * hip. After the photo of the first statue by Pietro Canonica, which today's statue repeats. Metres for a man of 1.75 m.
 */
export function sadoun(cell: number, box: Box = WHOLE): Clay {
  const pose = standing()
  const clay = new Clay(...box, cell).cast(pose.skin())
  const head = new Head(pose)
  closeMouth(clay, head, pose)
  const at = (bone: string): Vec => pose.at(bone)
  const soft = clay.under(0.022)
  const throat = at('neck02')
  addTrousers(clay, pose, { R: [-0.3, 0, 0.95], L: [0.32, 0, 0.95] }, 0.76)

  // His hands are free, but not the waistcoat behind them.
  const hand = (side: 'L' | 'R', chest: number): Region => {
    const [elbow, wrist] = [at(`lowerarm01.${side}`), at(`wrist.${side}`)]
    return both(
      beyond(mix(elbow, wrist, 0.93), sub(wrist, elbow)),
      (_, __, z) => chest - z,
      bar([
        [...wrist, 0.07],
        [...at(`finger3-3.${side}`), 0.075],
      ]),
    )
  }
  const hands = either(hand('R', 0.178), hand('L', 0.16))
  const skull = ball(head.place(0, 0, -0.06), [0.14, 0.17, 0.16])
  const clothed = both(
    beyond(add(throat, [0, 0.005, 0]), [0, -1, 0]),
    (x, y, z) => -hands(x, y, z),
    (x, y, z) => -skull(x, y, z),
  )
  const sleeves = either(sleeve(pose, 'L'), sleeve(pose, 'R'))
  const noSleeves: Region = (x, y, z) => -sleeves(x, y, z)

  // Shirt and waistcoat.
  dress(clay, soft, 0.008, clothed)
  const vest: Region = (x, y, z) => {
    const points = 0.035 * (1 - Math.abs(Math.abs(x - 0.01) - 0.035) / 0.05)
    const neck = y - 1.27 - Math.abs(x) * 1.9
    return Math.max(WAIST - points - y, neck, z - 0.24)
  }
  dress(clay, soft, 0.017, both(clothed, vest, noSleeves))
  addCollar(clay, soft, throat, both(clothed, noSleeves))

  addCoat(clay, pose, clothed, sleeves)
  addCoatDetails(clay, pose, sleeves)
  addHair(clay, head, {
    ...{ line: 0.07, end: 0.07, thick: 0.007, strands: 23, deep: 0.0012, full: 0, ears: false },
  })
  addMoustache(clay, head)
  drawEyes(clay, head, 0.8)
  addCap(clay, head)
  addPapers(clay, pose)
  return clay
}

/** His body without clothes, already in its pose. */
function standing(): Pose {
  const body = person(SADOUN_BODY)
  const skin = Array.from(body.quads, (corner) => body.corners[corner * 3 + 1] ?? 0)
  const low = skin.reduce((least, y) => Math.min(least, y), Infinity)
  const size = 1.77 / (skin.reduce((most, y) => Math.max(most, y), -Infinity) - low)
  const man = reshaped(body, ([x, y, z]): Vec => [x * size, (y - low) * size, z * size])
  const pose = new Pose(man)
  pose.leg('R', [-0.15, 0.06, 0.0], [-0.1, 0, 1]).foot('R', [-0.3, 0, 1], [0, -1, 0])
  pose.leg('L', [0.15, 0.06, 0.02], [0.1, 0, 1]).foot('L', [0.32, 0, 1], [0, -1, 0])
  // He looks down at the people in front of him.
  const neck = ['neck01', 'neck02', 'neck03', 'head']
  pose.bend(neck, [0, 1, 0], 6).bend(neck, [1, 0, 0], 9)
  pose.arm('R', [-0.15, 1.2, 0.225], [-0.75, -1, -0.25], 0.12)
  pose.hand('R', [0.8, 0.6, 0.1], [-0.1, 0.1, -1])
  pose.arm('L', [0.25, 1.0, 0.2], [1, 0.3, -0.25], 0.12)
  pose.hand('L', [-0.97, 0.05, 0.16], [0.05, 0.3, -0.95])
  pose.finger('R', 2, [14, 16, 10])
  for (const finger of [3, 4, 5]) pose.finger('R', finger, [22 + finger * 3, 34, 20])
  for (const finger of [2, 3, 4, 5]) pose.finger('L', finger, [12 + finger * 2, 22, 14])
  return pose.finger('L', 1, [10, 18, 12]).finger('R', 1, [4, 12, 8])
}

/** The open front of his coat. On his right it falls straight, and on his left it is swept back over the papers. */
function edges(y: number): readonly [right: number, left: number] {
  const low = Math.max(0, 1.14 - y)
  const neck = 0.16 * Math.max(0, y - 1.3)
  return [
    -0.06 - neck - 0.05 * Math.min(1, low / 0.25),
    0.035 + neck + Math.min(0.15, 0.9 * low * low + 0.3 * low),
  ]
}
const opening: Region = (x, y, z) => {
  const [right, left] = edges(y)
  return Math.max(right - x, x - left, -z)
}

/** The lapels lie on the coat as a second layer. Above the notch they become its collar. */
const lapels: Region = (x, y, z) => {
  const out = opening(x, y, 1)
  const wide = y < 1.355 ? 0.08 * Math.min(1, Math.max(0, (y - 1.1) / 0.2)) : 0.05
  const notch = Math.abs(y - 1.362) < 0.008 ? 0.03 - out : 1
  return Math.max(out - wide, 1.1 - y, y - 1.56, -z, -notch)
}

function addCoat(clay: Clay, pose: Pose, clothed: Region, sleeves: Region): void {
  const form = clay.copy()
  const back = pose.at('spine02')[2]
  const chest = bar([
    [0.1, 1.34, back, 0.115],
    [0.1, 1.14, 0.01, 0.125],
  ])
  const arms = either(
    ...(['L', 'R'] as const).map((side) =>
      bar([
        [...pose.at(`lowerarm01.${side}`), 0.07],
        [...pose.at(`finger3-3.${side}`), 0.09],
      ]),
    ),
  )
  // The skirt of the coat hangs free from his waist, wider towards the hem.
  const skirt = gown(
    [
      [1.2, 0.005, -0.005, 0.165, 0.115],
      [0.96, 0.01, -0.005, 0.192, 0.135],
      [0.74, 0.025, 0.0, 0.235, 0.155],
      [0.42, 0.035, 0.0, 0.285, 0.172],
    ],
    { count: 9, deep: [0, 0.055], turn: 0.25 },
  )
  form.work((d, x, y, z) => {
    const trunk = Math.max(
      Math.min(d, chest(Math.max(0.1, Math.abs(x)), y, z)),
      -arms(x, y, z),
      y < 1.35 ? Math.abs(x) - 0.195 : -1,
      1.02 - y,
    )
    return blend(trunk, skirt(x, y, z), 0.09)
  })
  form.soften(0.03).settle()
  const inside = form.copy()
  form.work((d, x, y, z) => Math.min(d, sleeves(x, y, z)))
  const under = form.under(0.014)
  const coat = both(
    clothed,
    (x, y, z) => (sleeves(x, y, z) < 0.025 ? -1 : HEM - y),
    (x, y, z) => -opening(x, y, z),
  )
  // Below his waist the coat is only a sheet of cloth, so you see its lining behind his legs.
  const sheet = clay.empty()
  dress(sheet, under, 0.014, coat, 0.002)
  dress(
    sheet,
    under,
    0.022,
    both(coat, lapels, (x, y, z) => -sleeves(x, y, z)),
  )
  sheet.work((d, _, y, __, i) => (y > 0.93 ? d : Math.max(d, -(inside.field[i] ?? 0) - 0.006)))
  clay.join(sheet, 0.002)
}

/** A folded collar with a tie, and the buttons of the waistcoat. */
function addCollar(clay: Clay, soft: Clay, throat: Vec, clothed: Region): void {
  const knot = throat[1] - 0.042
  const stand = both(
    beyond(add(throat, [0, 0.02, 0]), [0, -1, -0.35]),
    beyond(add(throat, [0, -0.045, 0]), [0, 1, 0.35]),
    bar([
      [throat[0], throat[1] - 0.05, throat[2], 0.11],
      [throat[0], throat[1] + 0.05, throat[2], 0.11],
    ]),
  )
  const neck = clay.under(0.01)
  dress(clay, neck, 0.009, stand)
  // Both points of the collar leave a gap for the tie.
  const points: Region = (x, y, z) => {
    const [across, down] = [Math.abs(x - throat[0]), knot + 0.008 - y]
    return Math.max(down * 0.75 + 0.004 - across, across - 0.06, down - 0.045, -0.012 - down, -z)
  }
  dress(clay, neck, 0.014, points)
  const tie: Region = (x, y, z) => {
    const down = knot - y
    const wide = down < 0.012 ? 0.0165 : 0.0125 + 0.09 * (down - 0.012)
    return Math.max(Math.abs(x - throat[0]) - wide, -0.016 - down, down - 0.25, -z)
  }
  dress(
    clay,
    soft,
    0.016,
    both(clothed, tie, (_, y) => 1.24 - y),
  )
  const shape = ball([throat[0], knot, neckFront(clay, throat[0], knot)], [0.018, 0.018, 0.012])
  clay.work((d, x, y, z) => Math.min(d, shape(x, y, z)), ...near([throat[0], knot, 0.1], 0.12))
  clay.settle()
  const front = curve([
    [0.01, 1.25, 0.44],
    [0.012, 1.12, 0.44],
    [0.012, WAIST, 0.44],
  ])
  seam(clay, onto(clay, front, [0, 0, -1]), 0.007, 0.0035)
  for (const high of [1.22, 1.16, 1.1, 1.04]) {
    const [spot] = onto(clay, [[0.024, high, 0.44]], [0, 0, -1])
    if (!spot) continue
    const button = ball(spot, [0.008, 0.008, 0.007])
    clay.work((d, x, y, z) => Math.min(d, button(x, y, z)), ...near(spot, 0.03))
  }
}

const neckFront = (clay: Clay, x: number, y: number): number =>
  onto(clay, [[x, y, 0.4]], [0, 0, -1])[0]?.[2] ?? 0

const near = (middle: Vec, reach: number): [Vec, Vec] => [
  sub(middle, [reach, reach, reach]),
  add(middle, [reach, reach, reach]),
]

/** Edges, a breast pocket, cuffs, creases and folds. */
function addCoatDetails(clay: Clay, pose: Pose, sleeves: Region): void {
  const draw = (points: readonly Vec[], wide: number, high: number): void =>
    seam(clay, onto(clay, curve(points), [0, 0, -1]), wide, high)
  const heights = [1.06, 0.96, 0.86, 0.76, 0.66, 0.56, HEM + 0.01]
  draw(
    heights.map((y): Vec => [edges(y)[0] - 0.008, y, 0.42]),
    ...([0.01, 0.004] as const),
  )
  draw(
    heights.map((y): Vec => [edges(y)[1] + 0.008, y, 0.42]),
    ...([0.01, 0.004] as const),
  )
  for (const side of ['L', 'R'] as const) {
    const [shoulder, elbow, wrist] = (['upperarm01', 'lowerarm01', 'wrist'] as const).map((bone) =>
      pose.at(`${bone}.${side}`),
    ) as [Vec, Vec, Vec]
    const around = sub(wrist, shoulder)
    const own = bar([
      [...mix(shoulder, elbow, 0.3), 0.1],
      [...elbow, 0.1],
      [...mix(elbow, wrist, 0.85), 0.09],
    ])
    // Folds run slanted around a sleeve, and never straight along it.
    crumple(clay, {
      region: both(own, (x, y, z) => sleeves(x, y, z) - 0.03),
      way: [around[1] - around[0] * 0.5, -around[0] - around[1] * 0.5, 0.3],
      ...({ every: 0.045, long: 0.14, deep: 0.006 } as const),
    })
    const [hip, knee, foot] = (['upperleg01', 'lowerleg01', 'foot'] as const).map((bone) =>
      pose.at(`${bone}.${side}`),
    ) as [Vec, Vec, Vec]
    draw(
      [
        [hip[0] * 0.95, hip[1] - 0.04, 0.42],
        [knee[0], knee[1], 0.42],
        [foot[0], 0.14, 0.42],
      ],
      ...([0.016, 0.007] as const),
    )
  }
  crumple(clay, {
    region: (_, y) => Math.max(y - 0.92, 0.1 - y),
    ...({ way: [0.08, 1, 0], every: 0.06, long: 0.45, deep: 0.005 } as const),
  })
  // The coat is pulled from his left shoulder towards the papers.
  crumple(clay, {
    region: both(
      (x, y) => Math.max(y - 1.34, 0.95 - y, 0.1 - Math.abs(x)),
      (x, y, z) => 0.03 - sleeves(x, y, z),
    ),
    ...({ way: [0.3, -1, 0], every: 0.08, long: 0.3, deep: 0.0045 } as const),
  })
}

function addMoustache(clay: Clay, head: Head): void {
  const line = [-0.027, -0.014, 0, 0.014, 0.027].map((a) => head.place(a, -0.055 - 9 * a * a, 0.09))
  const back = head.ahead.map((v) => -v) as unknown as Vec
  seam(clay, onto(clay, line, back), 0.0115, 0.0075)
}

/** The سدارة: a folded cap, long from front to back, with a turned-up edge and a deep crease on top. */
function addCap(clay: Clay, head: Head): void {
  const low = 0.038
  const shape = (x: number, y: number, z: number, more: number): number => {
    const [a, b, c] = head.seen(x, y, z)
    const t = Math.min(1, Math.max(0, (b - low) / 0.13))
    // Its front and back points are higher than its middle.
    const along = (c + 0.07) / 0.118
    const top = 0.16 + 0.014 * along * along - b
    const wide = 0.086 - 0.056 * t ** 1.4 + more
    const long = 0.118 - 0.016 * t * t + more
    const round = Math.hypot(a / wide, (c + 0.07) / long) - 1
    return Math.max(round * wide * 0.95, -top, low + 0.07 * Math.max(0, -along) * -0.3 - b)
  }
  const crease: Region = (x, y, z) => {
    const [a, b] = head.seen(x, y, z)
    return Math.hypot(a * 1.5, b - 0.176) - 0.016
  }
  const [from, to] = near(head.place(0, 0.1, -0.07), 0.19)
  clay.work(
    (d, x, y, z) => {
      const [, b, c] = head.seen(x, y, z)
      // The turned-up edge is a second layer. It rises to a point at the front and at the back.
      const edge = b - (0.078 + 0.03 * Math.min(1, Math.abs(c + 0.07) / 0.11) ** 2)
      const cap = Math.max(shape(x, y, z, 0), -crease(x, y, z))
      return Math.min(d, cap, Math.max(shape(x, y, z, 0.0065), edge))
    },
    from,
    to,
  )
}

/** A bundle of papers between his hand and his hip. */
function addPapers(clay: Clay, pose: Pose): void {
  const wrist = pose.at('wrist.L')
  const middle = mix(pose.at('finger3-1.L'), wrist, 0.25)
  const out = unit([0.25, 0.1, 1])
  const side = unit(cross([0.1, 1, 0], out))
  const up = cross(out, side)
  const place = add(middle, [0.0, 0.075, -0.028])
  clay.work(
    (d, x, y, z) => {
      const from = sub([x, y, z], place)
      const [a, b, c] = [dot(from, side), dot(from, up), dot(from, out)]
      // The sheets do not lie exactly on each other.
      const loose = 0.004 * Math.sign(Math.sin(c * 420))
      return Math.min(
        d,
        Math.max(Math.abs(a + loose) - 0.088, Math.abs(b) - 0.07, Math.abs(c) - 0.013),
      )
    },
    ...near(place, 0.16),
  )
}
