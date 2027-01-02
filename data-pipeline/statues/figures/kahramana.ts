import { person } from '../body.ts'
import { Clay, type Box } from '../clay.ts'
import {
  ball,
  bar,
  beyond,
  both,
  crumple,
  curve,
  distanceOf,
  dress,
  either,
  gown,
  onto,
  panel,
  seam,
  type Region,
} from '../cloth.ts'
import { addHair, closeMouth, drawEyes, Head } from '../head.ts'
import { reshaped } from '../parts.ts'
import { Pose } from '../pose.ts'
import { add, cross, dot, length, mix, scale, sub, unit, type Vec } from '../vector.ts'

export const KAHRAMANA_BODY = {
  'macrodetails/caucasian-female-young': 1,
  'macrodetails/universal-female-young-averagemuscle-averageweight': 1,
  'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions': 0.7,
  'nose/nose-scale-vert-incr': 0.6,
  'nose/nose-scale-depth-incr': 0.3,
  'eyes/l-eye-scale-incr': 1,
  'eyes/r-eye-scale-incr': 1,
  'armslegs/r-hand-scale-incr': 0.5,
  'armslegs/l-hand-scale-incr': 0.5,
} as const

const WHOLE: Box = [
  [-0.68, -0.03, -0.38],
  [0.42, 1.96, 0.56],
]

/** Her jar lies on its side: where its foot is, where its mouth is, and metres across at its widest place. */
const JAR = { foot: [-0.1, 1.24, 0.25], mouth: [-0.43, 1.17, 0.4], belly: 0.125 } as const
/** Metres above the ground where her skirt begins. */
const WAIST = 1.03

/**
 * كهرمانة after the statue of محمد غني حكمت. She lifts her jar with one arm above it and the other one below, and pours.
 * Her braid lies around her head like a crown, as in the photo of his workshop from 1969. Metres for a woman of 1.75 m.
 */
export function kahramana(cell: number, box: Box = WHOLE): Clay {
  const pose = standing()
  const clay = new Clay(...box, cell).cast(pose.skin())
  const head = new Head(pose)
  closeMouth(clay, head, pose)
  const soft = clay.under(0.022)
  addDress(clay, soft, pose)
  addSkirt(clay, pose)
  addHairdo(clay, head)
  addJar(clay)
  drawEyes(clay, head)
  return clay
}

function standing(): Pose {
  const body = person(KAHRAMANA_BODY)
  const skin = Array.from(body.quads, (corner) => body.corners[corner * 3 + 1] ?? 0)
  const low = skin.reduce((least, y) => Math.min(least, y), Infinity)
  const size = 1.72 / (skin.reduce((most, y) => Math.max(most, y), -Infinity) - low)
  const woman = reshaped(body, ([x, y, z]): Vec => [x * size, (y - low) * size, z * size])
  const pose = new Pose(woman)
  // Her weight is on her left leg, and her hip and back follow.
  const spine = ['spine04', 'spine03', 'spine02', 'spine01']
  pose.turn('root', [0, 1, 0], -10).bend(spine, [0, 0, 1], -4).bend(spine, [0, 1, 0], -6)
  const neck = ['neck01', 'neck02', 'neck03', 'head']
  pose.bend(neck, [1, 0, 0], 9).bend(neck, [0, 0, 1], 5).bend(neck, [0, 1, 0], -6)
  pose.leg('R', [-0.13, 0.075, 0.08], [-0.15, 0, 1]).foot('R', [-0.35, 0, 1], [0, -1, 0])
  pose.leg('L', [0.095, 0.075, -0.05], [0.15, 0, 1]).foot('L', [0.3, 0, 1], [0, -1, 0])
  // One elbow is as high as her hair, and this hand holds the jar from above. The other one carries its neck.
  pose.arm('R', [-0.33, 1.4, 0.28], [-0.55, 1, -0.15], 0.55)
  pose.hand('R', [0.1, -0.85, 0.35], [0.75, -0.35, 0.1])
  pose.arm('L', [-0.13, 1.06, 0.34], [0.8, -0.6, -0.2], 0.2)
  pose.hand('L', [-0.97, -0.05, 0.2], [0.05, 0.95, 0.2])
  for (const finger of [2, 3, 4, 5]) {
    pose.finger('R', finger, [26, 34, 22], (finger - 3) * 3)
    pose.finger('L', finger, [16, 26, 18], (finger - 3) * -3)
  }
  pose.finger('R', 1, [12, 16, 12])
  return pose.finger('L', 1, [8, 12, 10])
}

/** A close bodice with short sleeves and a wide round neck. */
function addDress(clay: Clay, soft: Clay, pose: Pose): void {
  const at = (bone: string): Vec => pose.at(bone)
  const arm = (side: 'L' | 'R'): Region => {
    const [shoulder, elbow] = [at(`upperarm01.${side}`), at(`lowerarm01.${side}`)]
    return bar([
      [...mix(shoulder, elbow, 0.5), 0.075],
      [...elbow, 0.1],
      [...at(`wrist.${side}`), 0.09],
      [...at(`finger3-3.${side}`), 0.11],
    ])
  }
  const neck = at('neck01')
  const open = ball(add(neck, [-0.005, 0.035, 0.07]), [0.115, 0.13, 0.13])
  const free = either(arm('L'), arm('R'), open)
  const covered = both(
    (x, y, z) => -free(x, y, z),
    beyond(add(neck, [0, 0.03, 0]), [0, -1, 0]),
    (_, y) => WAIST - 0.08 - y,
  )
  dress(clay, soft, 0.014, covered)
  clay.settle()
  addHems(clay, pose)
  crumple(clay, {
    region: both(covered, (_, y) => y - 1.3),
    ...({ way: [0.5, 1, 0], every: 0.042, long: 0.3, deep: 0.007 } as const),
  })
}

/** A raised edge around the neck and around both sleeves. */
function addHems(clay: Clay, pose: Pose): void {
  const around = (middle: Vec, axis: Vec, far: number): Vec[] => {
    const way = unit(axis)
    const side = unit(cross(way, [0, 0.3, 1]))
    const other = cross(way, side)
    return Array.from({ length: 41 }, (_, i): Vec[] => {
      const angle = (i / 40) * Math.PI * 2
      const out = add(scale(side, Math.cos(angle)), scale(other, Math.sin(angle)))
      return onto(clay, [add(middle, scale(out, far))], scale(out, -1))
    }).flat()
  }
  for (const side of ['L', 'R'] as const) {
    const [shoulder, elbow] = [pose.at(`upperarm01.${side}`), pose.at(`lowerarm01.${side}`)]
    const ring = around(mix(shoulder, elbow, 0.36), sub(elbow, shoulder), 0.095)
    seam(clay, ring, 0.011, 0.008)
  }
}

/** A wrapped skirt, open below one knee, with a broad knot of cloth around her hips. */
function addSkirt(clay: Clay, pose: Pose): void {
  const [hipR, hipL, kneeR, kneeL] = (
    ['upperleg01.R', 'upperleg01.L', 'lowerleg01.R', 'lowerleg01.L'] as const
  ).map((bone) => pose.at(bone)) as [Vec, Vec, Vec, Vec]
  const [hip, knee] = [mix(hipR, hipL, 0.5), mix(kneeR, kneeL, 0.5)]
  const cloth = gown(
    [
      [WAIST + 0.02, hip[0], hip[2] - 0.005, 0.145, 0.108],
      [0.9, hip[0], hip[2] - 0.01, 0.19, 0.14],
      [0.72, hip[0], hip[2] - 0.005, 0.192, 0.145],
      [knee[1], knee[0], knee[2] - 0.01, 0.168, 0.128],
      [0.3, knee[0] + 0.005, knee[2] - 0.035, 0.158, 0.118],
      [0.16, knee[0] + 0.01, knee[2] - 0.05, 0.165, 0.118],
    ],
    { count: 9, deep: [0, 0.06], turn: 0.5 },
  )
  // The hem falls from her raised side to the heel of the other leg, and shows both feet.
  const hem: Region = (x, y, z) =>
    0.27 + 0.1 * Math.sin((x - knee[0]) * 7 + 2.2) + Math.max(0, z - knee[2]) * 0.55 - y
  clay.join(
    clay.empty().work((_, x, y, z) => Math.max(cloth(x, y, z), hem(x, y, z))),
    0.014,
  )
  clay.settle()
  const line = (points: readonly (readonly [number, number])[], pieces = 10): Vec[] =>
    onto(
      clay,
      curve(
        points.map(([x, y]): Vec => [x, y, 0.52]),
        pieces,
      ),
      [0, 0, -1],
    )
  // The edge of the wrap runs over the front.
  seam(
    clay,
    line([
      [hip[0] + 0.12, 0.98],
      [hip[0] + 0.05, 0.8],
      [hip[0] + 0.035, 0.55],
      [hip[0] + 0.07, 0.36],
    ]),
    ...([0.016, 0.011] as const),
  )
  const thigh = mix(hipR, kneeR, 0.52)
  // One of the large ovals that the sculptor cut into the clothes of all his figures.
  panel(clay, {
    ...{ middle: [thigh[0] - 0.035, thigh[1] + 0.02, thigh[2] + 0.1], out: [-0.45, 0, 1] },
    ...{ up: [0.04, 1, 0], wide: 0.07, high: 0.2, lip: 0.009, deep: 0.009, pointed: 0.25 },
  })
  crumple(clay, {
    region: (x, y) => Math.max(y - 0.92, 0.2 - y, hip[0] + 0.045 - x),
    ...({ way: [-0.25, 1, 0], every: 0.05, long: 0.4, deep: 0.006 } as const),
  })
  for (const [up, thick] of [
    [WAIST - 0.005, 0.016],
    [WAIST - 0.035, 0.017],
    [WAIST - 0.065, 0.013],
  ] as const) {
    const ring = Array.from({ length: 49 }, (_, i): Vec[] => {
      const angle = (i / 48) * Math.PI * 2
      const far: Vec = [
        hip[0] + Math.sin(angle) * 0.3,
        up + 0.018 * Math.sin(angle + 0.6),
        hip[2] + Math.cos(angle) * 0.3,
      ]
      return onto(clay, [far], sub([hip[0], far[1], hip[2]], far))
    }).flat()
    seam(clay, ring, thick, 0.011)
  }
}

/** A thick braid around her head, and long hair that falls over her back. */
function addHairdo(clay: Clay, head: Head): void {
  addHair(clay, head, {
    ...{ line: 0.052, end: 0.085, thick: 0.014, strands: 21, deep: 0.0022, full: 2.4, ears: true },
  })
  const fall: Region = (x, y, z) => {
    const [a, b, c] = head.seen(x, y, z)
    if (b > 0.03 || b < -0.4) return 1
    const down = Math.max(0, -b) / 0.36
    const wide = 0.09 + 0.035 * Math.sin(Math.min(1, down) * 2.4)
    const strand = 0.005 * Math.cos(a * 190 + Math.sin(b * 22) * 1.6)
    const deep = 0.046 - 0.016 * down
    const round = Math.hypot(a / wide, (c + 0.112 + 0.045 * Math.sin(down * 1.5)) / deep) - 1
    return Math.max(round * deep - strand, -0.34 - 0.05 * Math.cos(a * 30) - b)
  }
  clay.join(
    clay.empty().work((_, x, y, z) => fall(x, y, z)),
    0.03,
  )
  // Every strand of the braid is an egg that lies slanted on the ring.
  const beads = 24
  const strands = Array.from({ length: beads }, (_, i) => {
    const angle = (i / beads) * Math.PI * 2
    const [aside, front] = [Math.sin(angle), Math.cos(angle)]
    const middle = head.place(aside * 0.079, 0.07 - 0.012 * front, front * 0.094 - 0.074)
    const along = unit(add(scale(head.left, front * 0.083), scale(head.ahead, -aside * 0.098)))
    const way = scale(unit(add(along, scale(head.up, 0.75))), 0.0125)
    return bar([
      [...sub(middle, way), 0.0175],
      [...add(middle, way), 0.0175],
    ])
  })
  const braid = either(...strands)
  const reach: Vec = [0.17, 0.17, 0.17]
  const crown = head.place(0, 0.077, -0.07)
  clay.work((d, x, y, z) => Math.min(d, braid(x, y, z)), sub(crown, reach), add(crown, reach))
}

/** The jar is hollow at its mouth, and a hand holds one of its two small handles. */
function addJar(clay: Clay): void {
  const { foot, mouth, belly } = JAR
  const way = unit(sub(mouth, foot))
  const long = distanceOf(mouth, foot)
  /** The share of the way from its foot to its mouth, and how thick it is there. */
  const outline = curve(
    [
      [-0.02, 0.36, 0],
      [0.12, 0.62, 0],
      [0.34, 0.94, 0],
      [0.52, 1, 0],
      [0.7, 0.8, 0],
      [0.84, 0.58, 0],
      [0.92, 0.64, 0],
      [0.95, 0.82, 0],
      [1, 0.84, 0],
    ],
    8,
  )
  const body: Region = (x, y, z) => {
    const from = sub([x, y, z], foot)
    const share = dot(from, way) / long
    const aside = length(sub(from, scale(way, share * long)))
    const i = Math.max(
      1,
      outline.findIndex(([at]) => at >= share),
    )
    const [a, b] = [outline[i - 1] ?? [0, 0, 0], outline[i] ?? [0, 0, 0]]
    const t = Math.max(0, Math.min(1, (share - a[0]) / (b[0] - a[0] || 1)))
    const thick = (a[1] + (b[1] - a[1]) * t) * belly
    return Math.max((aside - thick) * 0.85, (-0.02 - share) * long, (share - 1) * long)
  }
  const inside = bar([
    [...mix(foot, mouth, 0.74), belly * 0.3],
    [...mix(foot, mouth, 1), belly * 0.52],
    [...mix(foot, mouth, 1.2), belly * 0.85],
  ])
  const side = unit(cross(way, [0, 1, 0]))
  const over = cross(side, way)
  const handles = either(
    ...[1, -1].map((sign) => {
      const out = scale(over, sign)
      return bar(
        curve([
          add(mix(foot, mouth, 0.55), scale(out, belly * 0.9)),
          add(mix(foot, mouth, 0.72), scale(out, belly * 1.18)),
          add(mix(foot, mouth, 0.88), scale(out, belly * 0.72)),
        ]).map((p) => [...p, 0.014] as const),
      )
    }),
  )
  const whole: Region = (x, y, z) =>
    Math.max(Math.min(body(x, y, z), handles(x, y, z)), -inside(x, y, z))
  clay.join(
    clay.empty().work((_, x, y, z) => whole(x, y, z)),
    0.004,
  )
  clay.settle()
}
