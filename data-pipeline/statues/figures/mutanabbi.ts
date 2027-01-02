import { person } from '../body.ts'
import { Clay, type Box } from '../clay.ts'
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
import { closeMouth, drawEyes, Head } from '../head.ts'
import { reshaped } from '../parts.ts'
import { Pose } from '../pose.ts'
import { add, mix, scale, sub, unit, type Vec } from '../vector.ts'

export const MUTANABBI_BODY = {
  'macrodetails/caucasian-male-young': 0.5,
  'macrodetails/caucasian-male-old': 0.5,
  'macrodetails/universal-male-young-averagemuscle-averageweight': 1,
  'nose/nose-scale-vert-incr': 0.5,
  'nose/nose-scale-depth-incr': 0.5,
  'nose/nose-hump-incr': 0.4,
  'eyebrows/eyebrows-trans-down': 0.5,
  'armslegs/r-hand-scale-incr': 1,
  'armslegs/l-hand-scale-incr': 1.2,
  'armslegs/r-hand-fingers-diameter-incr': 0.8,
  'armslegs/l-hand-fingers-diameter-incr': 0.8,
  'armslegs/r-lowerarm-scale-horiz-incr': 0.6,
  'armslegs/r-lowerarm-scale-depth-incr': 0.6,
} as const

const WHOLE: Box = [
  [-0.78, -0.03, -0.42],
  [0.56, 2.06, 0.46],
]
/** Metres above his feet: the hem of his robe, and his belt. */
const HEM = 0.075
const BELT = { low: 0.985, high: 1.1 } as const

/**
 * المتنبي after the statue of سعد الربيعي at the end of his street. He looks up to the hand that he lifts, and the other
 * hand holds his open cloak, which the wind takes to one side. Metres for a man of 1.75 m, without his turban.
 */
export function mutanabbi(cell: number, box: Box = WHOLE): Clay {
  const pose = standing()
  const clay = new Clay(...box, cell).cast(pose.skin())
  const head = new Head(pose)
  closeMouth(clay, head, pose)
  addRobe(clay, pose, head)
  addCloak(clay, pose, head)
  addBeard(clay, head)
  addTurban(clay, head)
  drawEyes(clay, head, 0.9)
  return clay
}

function standing(): Pose {
  const body = person(MUTANABBI_BODY)
  const skin = Array.from(body.quads, (corner) => body.corners[corner * 3 + 1] ?? 0)
  const low = skin.reduce((least, y) => Math.min(least, y), Infinity)
  const size = 1.75 / (skin.reduce((most, y) => Math.max(most, y), -Infinity) - low)
  const man = reshaped(body, ([x, y, z]): Vec => [x * size, (y - low) * size, z * size])
  const pose = new Pose(man)
  pose.leg('R', [-0.13, 0.065, 0.05], [-0.2, 0, 1]).foot('R', [-0.62, 0, 0.8], [0, -1, 0])
  pose.leg('L', [0.13, 0.065, -0.01], [0.25, 0, 1]).foot('L', [0.5, 0, 0.9], [0, -1, 0])
  const spine = ['spine04', 'spine03', 'spine02', 'spine01']
  pose.bend(spine, [0, 1, 0], -10).bend(spine, [1, 0, 0], -4)
  // He looks past his hand into the sky.
  const neck = ['neck01', 'neck02', 'neck03', 'head']
  pose.bend(neck, [0, 1, 0], -46).bend(neck, [1, 0, -0.8], -19)
  const shoulder = pose.at('upperarm01.R')
  pose.arm('R', add(shoulder, [-0.34, 0.33, 0.12]), [-0.75, -0.7, 0.1], 0.35)
  pose.hand('R', [0.22, 0.97, 0.05], [0.86, -0.1, 0.35])
  pose.arm('L', [0.045, 1.235, 0.235], [1, -0.55, -0.25], 0.2)
  pose.hand('L', [-0.95, 0.12, 0.05], [0, -0.3, -1])
  ;[6, 10, 16, 24].forEach((degrees, i) =>
    pose.finger('R', i + 2, [degrees, degrees * 1.1, degrees * 0.7], (1.5 - i) * 5),
  )
  pose.finger('R', 1, [6, 10, 12])
  for (const finger of [2, 3, 4, 5]) pose.finger('L', finger, [50, 74, 46])
  return pose.finger('L', 1, [18, 20, 14])
}

/** A long robe with buttons down to a broad belt, and shoes below its hem. */
function addRobe(clay: Clay, pose: Pose, head: Head): void {
  const at = (bone: string): Vec => pose.at(bone)
  const soft = clay.under(0.03)
  const neck = at('neck02')
  const skull = ball(head.place(0, 0, -0.06), [0.13, 0.15, 0.15])
  const arms = either(
    bar([
      [...mix(at('upperarm01.R'), at('lowerarm01.R'), 0.4), 0.09],
      [...at('lowerarm01.R'), 0.1],
      [...at('finger3-3.R'), 0.13],
    ]),
    // The hand is free, but not the robe behind it.
    both(
      bar([
        [...at('lowerarm01.L'), 0.09],
        [...at('finger3-3.L'), 0.09],
      ]),
      (_, __, z) => 0.18 - z,
    ),
  )
  const trunk = both(
    (x, y, z) => -arms(x, y, z),
    (x, y, z) => -skull(x, y, z),
    beyond(add(neck, [0, 0.0, 0]), [0, -1, -0.2]),
    (_, y) => BELT.high - 0.03 - y,
  )
  dress(clay, soft, 0.02, trunk)
  const skirt = gown(
    [
      [BELT.high - 0.02, 0, 0.01, 0.165, 0.132],
      [0.85, 0, 0.005, 0.187, 0.152],
      [0.5, 0, 0.01, 0.19, 0.16],
      [0.22, 0.005, 0.02, 0.205, 0.175],
      [HEM, 0.005, 0.025, 0.225, 0.19],
    ],
    { count: 13, deep: [0.01, 0.07], turn: 0.35 },
  )
  // Nothing of his skin is left below the belt: the robe hangs free, and his feet are in shoes.
  clay.work((d, _, y) => Math.max(d, BELT.low + 0.02 - y))
  clay.join(
    clay.empty().work((_, x, y, z) => skirt(x, y, z)),
    0.02,
  )
  const shoe = (side: 'L' | 'R', way: Vec): Region => {
    const foot = at(`foot.${side}`)
    const toe = add(foot, scale(unit(way), 0.2))
    return both(
      (_, y) => -y,
      bar([
        [foot[0], 0.045, foot[2], 0.052],
        [(foot[0] + toe[0]) / 2, 0.042, (foot[2] + toe[2]) / 2, 0.055],
        [toe[0], 0.034, toe[2], 0.036],
        [
          ...add(toe, scale(unit(way), 0.035)).map((v, i) => (i === 1 ? 0.05 : v)),
          0.014,
        ] as unknown as [number, number, number, number],
      ]),
    )
  }
  const shoes = either(shoe('R', [-0.62, 0, 0.8]), shoe('L', [0.5, 0, 0.9]))
  clay.join(clay.empty().work((_, x, y, z) => shoes(x, y, z)))
  // Cloth wound around his waist several times.
  const sash: Region = (x, y, z) => {
    const u = x / 0.184
    const v = (z - 0.012) / 0.156
    const angle = Math.atan2(v, u)
    const up = (y - BELT.low) / (BELT.high - BELT.low)
    const wound = Math.cos((up * 4 + 0.35 * Math.sin(angle * 2 + 1)) * Math.PI * 2)
    return Math.max(
      (Math.sqrt(u * u + v * v) - 1 - 0.03 * wound) * 0.156,
      BELT.low - y - 0.008 * Math.sin(angle * 3),
      y - BELT.high,
    )
  }
  clay.join(
    clay.empty().work((_, x, y, z) => sash(x, y, z)),
    0.006,
  )
  clay.settle()
  crumple(clay, {
    region: both(trunk, (_, y) => BELT.high + 0.01 - y),
    ...({ way: [0.12, 1, 0], every: 0.05, long: 0.32, deep: 0.015 } as const),
  })
  crumple(clay, {
    region: (_, y) => Math.max(y - BELT.low + 0.02, HEM + 0.04 - y),
    ...({ way: [0.08, 1, 0], every: 0.06, long: 0.5, deep: 0.013 } as const),
  })
  addFront(clay, neck)
}

/** The opening below his throat with a row of small loops, and two bands along the hem. */
function addFront(clay: Clay, neck: Vec): void {
  const line = (points: readonly Vec[]): Vec[] => onto(clay, curve(points), [0, 0, -1])
  const top = neck[1] - 0.045
  for (const x of [-0.021, 0.021])
    seam(
      clay,
      line([
        [neck[0] + x, top, 0.42],
        [neck[0] * 0.5 + x, 1.3, 0.42],
        [x * 0.6, 1.21, 0.42],
      ]),
      ...([0.0085, 0.006] as const),
    )
  for (let i = 0; i < 11; i++) {
    const up = top - 0.02 - i * 0.017
    const middle = neck[0] * (1 - i * 0.05)
    seam(
      clay,
      line([
        [middle - 0.017, up, 0.42],
        [middle, up + 0.003, 0.42],
        [middle + 0.017, up, 0.42],
      ]),
      ...([0.0062, 0.005] as const),
    )
  }
  for (const [up, high] of [
    [HEM + 0.016, 0.007],
    [HEM + 0.05, 0.005],
  ] as const) {
    const ring = Array.from({ length: 73 }, (_, i): Vec[] => {
      const angle = (i / 72) * Math.PI * 2
      const wave = up + 0.006 * Math.sin(angle * 18)
      const far: Vec = [Math.sin(angle) * 0.36, wave, 0.02 + Math.cos(angle) * 0.33]
      return onto(clay, [far], sub([0, wave, 0.02], far))
    }).flat()
    seam(clay, ring, 0.011, high)
  }
}

/** Where his cloak is open: the edge at his lifted arm, and the one in his other hand. Metres, by height. */
const EDGES: readonly (readonly [up: number, left: number, right: number])[] = [
  [1.5, -0.03, 0.05],
  [1.38, -0.075, 0.07],
  [1.24, -0.125, 0.02],
  [1.12, -0.165, 0.035],
  [0.95, -0.195, 0.09],
  [0.75, -0.215, 0.15],
  [0.5, -0.225, 0.19],
  [0.25, -0.2, 0.235],
]

function edgeAt(y: number, side: 1 | 2): number {
  const i = EDGES.findIndex(([up]) => up <= y)
  const [a, b] = [EDGES[Math.max(0, i - 1)], EDGES[i < 0 ? EDGES.length - 1 : i]]
  if (!a || !b) return 0
  const t = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0] || 1)))
  return a[side] + (b[side] - a[side]) * t
}

/** A wide cloak with large sleeves. */
function addCloak(clay: Clay, pose: Pose, head: Head): void {
  const at = (bone: string): Vec => pose.at(bone)
  const [shoulderR, elbowR] = [at('upperarm01.R'), at('lowerarm01.R')]
  const [shoulderL, elbowL, wristL] = [at('upperarm01.L'), at('lowerarm01.L'), at('wrist.L')]
  const cape = gown(
    [
      [1.5, 0.005, -0.035, 0.07, 0.06],
      [1.455, 0.005, -0.03, 0.135, 0.095],
      [1.39, 0.0, -0.025, 0.215, 0.13],
      [1.25, -0.005, -0.015, 0.25, 0.155],
      [1.0, -0.005, -0.02, 0.265, 0.165],
      [0.75, 0.0, -0.035, 0.3, 0.175],
      [0.5, 0.02, -0.05, 0.315, 0.18],
      [0.3, 0.05, -0.065, 0.325, 0.18],
      [0.06, 0.1, -0.08, 0.29, 0.165],
    ],
    { count: 7, deep: [0, 0.06], turn: 0.6 },
  )
  // The wind lifts its lower corner.
  const tail = gown(
    [
      [0.75, 0.24, -0.02, 0.075, 0.1],
      [0.5, 0.29, -0.01, 0.085, 0.11],
      [0.36, 0.335, -0.015, 0.1, 0.105],
      [0.24, 0.31, -0.03, 0.085, 0.09],
      [0.06, 0.24, -0.06, 0.06, 0.07],
    ],
    { count: 3, deep: [0.02, 0.12], turn: 0.8 },
  )
  // Short at his lifted arm, long behind his other side, and turned up at the edge that he holds.
  const lower: Region = (x, y, z) =>
    0.28 - 0.21 * step((x + 0.18) / 0.3) + 0.27 * step((z - 0.01) / 0.07) * step(x / 0.1) - y
  const open: Region = (x, y, z) => Math.max(edgeAt(y, 1) - x, x - edgeAt(y, 2), 0.0 - z, y - 1.52)
  const skull = ball(head.place(0, 0, -0.06), [0.13, 0.17, 0.15])
  const body: Region = (x, y, z) => {
    const cloth = Math.min(cape(x, y, z), tail(x, y, z))
    // Seen from below it is a sheet with air inside.
    const hollow = y < 0.4 ? -cloth - 0.05 : -1
    return Math.max(cloth, hollow, lower(x, y, z), -open(x, y, z), -skull(x, y, z))
  }
  // The sleeve has slipped down from his lifted arm and hangs below it.
  const along = unit(sub(elbowR, shoulderR))
  const end = add(elbowR, scale(along, -0.015))
  const wide = bar([
    [...shoulderR, 0.085],
    [...mix(shoulderR, elbowR, 0.5), 0.088],
    [...elbowR, 0.092],
  ])
  // It hangs deepest shortly before his elbow.
  const hanging = either(
    ...Array.from({ length: 11 }, (_, i) => {
      const share = 0.15 + i * 0.08
      const from = mix(shoulderR, elbowR, share)
      const deep = 0.2 * Math.sin(Math.min(1, share / 0.8) * Math.PI * 0.5) ** 1.5
      const fold = 0.012 * Math.cos(i * 2.1)
      return bar([
        [...from, 0.07],
        [from[0] + 0.02, from[1] - deep, from[2] + fold - 0.01, 0.045],
      ])
    }),
  )
  const mouth = bar([
    [...add(elbowR, scale(along, -0.07)), 0.052],
    [...add(elbowR, scale(along, 0.1)), 0.082],
  ])
  const sleeveR: Region = (x, y, z) =>
    Math.max(
      Math.min(wide(x, y, z), hanging(x, y, z)),
      beyond(end, scale(along, -1))(x, y, z),
      -mouth(x, y, z),
    )
  const cuff = mix(elbowL, wristL, 0.9)
  const sleeveL: Region = both(
    bar(
      curve([
        [...shoulderL],
        add(mix(shoulderL, elbowL, 0.5), [0.025, 0, 0]),
        add(elbowL, [0.0, 0.0, 0]),
        mix(elbowL, wristL, 0.5),
        [...wristL],
      ]).map((p, i) => [...p, 0.08 + 0.022 * Math.sin((i / 40) * Math.PI)] as const),
    ),
    beyond(cuff, sub(elbowL, wristL)),
  )
  const inner = bar([
    [...mix(elbowL, wristL, 0.8), 0.045],
    [...at('finger3-2.L'), 0.07],
  ])
  const cloak = clay
    .empty()
    .work((_, x, y, z) => Math.min(body(x, y, z), sleeveR(x, y, z), sleeveL(x, y, z)))
    .soften(0.012)
    .settle()
  // The skin of his arms stays where it is: the forearm comes out of one sleeve, and the hand out of the other.
  cloak.work((d, x, y, z) => Math.max(d, -inner(x, y, z)))
  clay.join(cloak, 0.004)
  clay.settle()
  addCloakFolds(clay, { shoulderR, elbowR, shoulderL, elbowL, wristL, cuff })
}

const step = (t: number): number => {
  const s = Math.max(0, Math.min(1, t))
  return s * s * (3 - 2 * s)
}

interface Arms {
  readonly shoulderR: Vec
  readonly elbowR: Vec
  readonly shoulderL: Vec
  readonly elbowL: Vec
  readonly wristL: Vec
  readonly cuff: Vec
}

function addCloakFolds(clay: Clay, arms: Arms): void {
  const { shoulderR, elbowR, shoulderL, elbowL, wristL, cuff } = arms
  const outside: Region = (x, y, z) =>
    Math.min(Math.max(edgeAt(y, 1) - x, x - edgeAt(y, 2)), z) + 0.012
  // Long folds from his shoulders to the ground.
  crumple(clay, {
    region: (x, y, z) => Math.max(outside(x, y, z), y - 1.42, 0.1 - y, Math.abs(x) - 0.42),
    ...({ way: [0.1, 1, 0], every: 0.085, long: 0.6, deep: 0.011 } as const),
  })
  // Folds run from his shoulder to the hand that pulls the cloth.
  crumple(clay, {
    region: bar([
      [...mix(shoulderL, elbowL, 0.1), 0.11],
      [...elbowL, 0.15],
      [...mix(elbowL, wristL, 0.75), 0.1],
    ]),
    ...({ way: [0.75, 0.62, 0.1], every: 0.06, long: 0.3, deep: 0.021 } as const),
  })
  crumple(clay, {
    region: bar([
      [...mix(shoulderR, elbowR, 0.2), 0.12],
      [...add(elbowR, [0.05, -0.08, 0]), 0.16],
    ]),
    ...({ way: [0.3, 1, 0.1], every: 0.055, long: 0.26, deep: 0.018 } as const),
  })
  // The broad hems of the cloak, and the embroidered ones of its sleeves.
  for (const side of [1, 2] as const) {
    const line = curve(
      EDGES.slice(1).map(([up]): Vec => [
        edgeAt(up, side) + (side === 1 ? -0.014 : 0.014),
        up,
        0.44,
      ]),
    )
    seam(clay, onto(clay, line, [0, 0, -1]), 0.015, 0.008)
  }
  const way = unit(sub(elbowL, wristL))
  const [side, over] = [unit([way[1], -way[0], 0]), [0, 0, 1] as Vec]
  for (const back of [0.012, 0.04]) {
    const middle = add(cuff, scale(way, back))
    const ring = Array.from({ length: 41 }, (_, i): Vec[] => {
      const angle = (i / 40) * Math.PI * 2
      const out = add(scale(side, Math.cos(angle)), scale(over, Math.sin(angle)))
      return onto(clay, [add(middle, scale(out, 0.16))], scale(out, -1))
    }).flat()
    seam(clay, ring, 0.01, 0.007)
  }
}

/** A short full beard with a moustache. */
function addBeard(clay: Clay, head: Head): void {
  const body = clay.copy().soften(0.007)
  const region: Region = (x, y, z) => {
    const [a, b, c] = head.seen(x, y, z)
    const wide = Math.abs(a)
    // From the ears along the cheeks to the corners of the mouth.
    const cheek = b + 0.052 - 0.55 * Math.max(0, -c - 0.012) - 0.1 * wide
    const mouth = 0.011 - Math.hypot(a * 0.42, b + 0.0665)
    // His lifted arm is as high as his chin, and nothing may grow there.
    const jaw = -0.124 - b + 0.55 * Math.max(0, 0.012 - c)
    return Math.max(cheek, mouth, jaw, -0.085 - c, wide - 0.095, c - 0.06)
  }
  clay.work((d, x, y, z, i) => {
    const edge = region(x, y, z)
    if (edge > 0.02) return d
    const [a, b, c] = head.seen(x, y, z)
    const full = 0.4 + 0.6 * Math.min(1, Math.max(0, -edge) / 0.02)
    const strand = 0.0016 * Math.cos(a * 620 + Math.sin(b * 170) * 2 + c * 260)
    const thick = 0.0125 * full + 0.008 * Math.max(0, (-b - 0.08) / 0.04)
    return Math.min(d, Math.max((body.field[i] ?? 0) - thick - strand, edge * 0.8))
  })
}

/** Long cloth wound around his head, heavy at the back, where it covers his neck. */
function addTurban(clay: Clay, head: Head): void {
  const [round, back] = [
    { a: 0.102, b: 0.09, c: 0.126, up: 0.064, ahead: -0.07 },
    { a: 0.094, b: 0.1, c: 0.078, up: -0.012, ahead: -0.142 },
  ]
  const wrap = (x: number, y: number, z: number): number => {
    const [a, b, c] = head.seen(x, y, z)
    const egg = (e: typeof round): number =>
      (Math.hypot(a / e.a, (b - e.up) / e.b, (c - e.ahead) / e.c) - 1) * e.b
    const both = Math.min(egg(round), egg(back))
    // Each layer climbs from one ear over the forehead to the other side.
    const layer = (b * 0.95 + a * 0.55 + c * 0.24) / 0.026
    const other = (b * 0.95 - a * 0.6 + c * 0.2) / 0.028
    const fold = (t: number): number => 1 - 2 * Math.abs(t - Math.floor(t) - 0.5) ** 1.5
    const which = a > 0.012 ? fold(layer) : fold(other)
    return both - 0.0125 * (which - 0.5)
  }
  const edge: Region = (x, y, z) => {
    const [a, b, c] = head.seen(x, y, z)
    // High on his forehead, down behind his ears, and low in his neck.
    return 0.043 - Math.abs(a) * 0.12 + 1.02 * Math.min(0, c + 0.03) - b - Math.max(0, -c - 0.15)
  }
  const cloth = clay.empty().work((_, x, y, z) => Math.max(wrap(x, y, z), edge(x, y, z)))
  clay.join(cloth, 0.002)
  clay.settle()
}
