import { person } from '../body.ts'
import { Clay, type Box } from '../clay.ts'
import {
  ball,
  bar,
  both,
  beyond,
  curve,
  dress,
  either,
  onto,
  panel,
  seam,
  type Region,
} from '../cloth.ts'
import { addBand, addHair, closeMouth, drawEyes, Head } from '../head.ts'
import { reshaped } from '../parts.ts'
import { Pose } from '../pose.ts'
import { rounder } from '../rounder.ts'
import { add, scale, sub, unit, type Vec } from '../vector.ts'

export const SHAHRAZAD_BODY = {
  'macrodetails/caucasian-female-young': 1,
  'macrodetails/universal-female-young-averagemuscle-averageweight': 0.7,
  'macrodetails/universal-female-young-averagemuscle-minweight': 0.3,
  'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions': 1,
  'nose/nose-scale-vert-incr': 0.5,
  'nose/nose-scale-depth-incr': 0.5,
  'nose/nose-hump-incr': 0.4,
  'eyes/l-eye-scale-incr': 1,
  'eyes/r-eye-scale-incr': 1,
} as const

const WHOLE: Box = [
  [-0.55, -0.03, -0.5],
  [0.75, 2.05, 0.55],
]

/**
 * She walks towards شهريار, who is on the right in the picture, and tells her story with both hands. Metres for a
 * woman of 1.75 m, above the ground.
 */
export function shahrazad(cell: number, box: Box = WHOLE): Clay {
  const body = person(SHAHRAZAD_BODY)
  const floor =
    Math.min(...body.bones.filter((b) => b.name.startsWith('toe')).map((b) => b.tail[1])) - 0.012
  const height = (bone: string): number =>
    body.bones.find(({ name }) => name === bone)?.head[1] ?? 0
  const [hip, throat, chin] = [height('upperleg01.L'), height('neck01'), height('head')]
  // Slimmer and taller than a living woman, with a long neck.
  const woman = reshaped(body, ([x, y, z]): Vec => {
    const legs = (Math.min(y, hip) - floor) * 1.1
    const back = Math.max(0, Math.min(y, throat) - hip) * 1.04
    const neck = Math.max(0, Math.min(y, chin) - throat) * 1.35
    return [x, legs + back + neck + Math.max(0, y - chin), z]
  })
  // She looks to the right. Her right side is the one that the viewer sees.
  const pose = new Pose(woman).turn('root', [0, 1, 0], 78)
  const spine = ['spine04', 'spine03', 'spine02', 'spine01']
  pose.bend(spine, [0, 1, 0], -14).bend(spine, [0, 0, 1], 5)
  pose.bend(['neck01', 'neck02', 'neck03', 'head'], [0, 1, 0], 16)
  pose.leg('R', [-0.05, 0.1, 0.09], [1, 0, 0.1]).foot('R', [0.95, -0.12, 0.3], [0.1, -1, 0])
  pose.leg('L', [0.09, 0.09, -0.08], [1, 0, -0.1]).foot('L', [1, 0, -0.05], [0, -1, 0])
  const shoulder = pose.at('upperarm01.R')
  // One hand is beside her brow with the palm to the viewer.
  pose.arm('R', add(shoulder, [0.09, 0.17, 0.2]), [-0.9, -0.6, 0.5], 0.3)
  pose.hand('R', [0.45, 0.86, 0.2], [0.35, -0.1, 0.93])
  const spread = [14, 8, 1, -7, -15]
  spread.forEach((degrees, i) => pose.finger('R', i + 1, i ? [4, 8, 6] : [4, 4, 4], -degrees))
  // The other one is open, as if the story lay in it.
  const other = pose.at('upperarm01.L')
  pose.arm('L', add(other, [0.38, -0.08, 0.02]), [-0.15, -1, -0.2], 0.2)
  pose.hand('L', [0.96, 0.2, 0.06], [-0.2, 0.97, 0.1])
  const open = [
    [10, 10, 10],
    [34, 30, 20],
    [10, 12, 10],
    [6, 10, 8],
    [-2, 6, 6],
  ] as const
  open.forEach((degrees, i) => pose.finger('L', i + 1, degrees, (i - 2) * 5))

  const skin = rounder({ corners: pose.corners(), quads: woman.quads })
  const clay = new Clay(...box, cell).cast(skin)
  const head = new Head(pose)
  closeMouth(clay, head, pose)
  const at = (bone: string): Vec => pose.at(bone)
  const [hipR, hipL, kneeR, kneeL] = [
    at('upperleg01.R'),
    at('upperleg01.L'),
    at('lowerleg01.R'),
    at('lowerleg01.L'),
  ]
  const [footR, footL] = [at('foot.R'), at('foot.L')]
  const neck = at('neck01')

  // Her dress: a close bodice, and wide trousers that open like bells above the ground.
  const soft = clay.under(0.03)
  const waist = add(at('spine04'), [0, 0.03, 0])
  const arms = bar([
    [...add(shoulder, scale(unit(sub(at('lowerarm01.R'), shoulder)), 0.16)), 0.09],
    [...at('lowerarm01.R'), 0.13],
    [...at('wrist.R'), 0.13],
    [...at('finger3-3.R'), 0.13],
  ])
  const armL = bar([
    [...add(other, scale(unit(sub(at('lowerarm01.L'), other)), 0.17)), 0.085],
    [...at('lowerarm01.L'), 0.1],
    [...at('wrist.L'), 0.1],
    [...at('finger3-3.L'), 0.12],
  ])
  const bare = either(arms, armL)
  const collar: Region = ball(add(neck, [0.05, 0.07, 0]), [0.115, 0.13, 0.1])
  const covered: Region = both(
    beyond(add(neck, [0, 0.05, 0]), [0, -1, 0]),
    (x, y, z) => -bare(x, y, z),
    (x, y, z) => -collar(x, y, z),
  )
  dress(clay, soft, 0.012, covered)
  const bell = (hip: Vec, knee: Vec, foot: Vec, back: number): Region =>
    bar([
      [hip[0] - 0.005, hip[1] - 0.02, hip[2], 0.105],
      [(hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2, (hip[2] + knee[2]) / 2, 0.1],
      [knee[0], knee[1], knee[2], 0.075],
      [knee[0] * 0.5 + foot[0] * 0.5 + back * 0.4, (knee[1] + foot[1]) / 2, foot[2], 0.085],
      [foot[0] + back, 0.05, foot[2], 0.12],
    ])
  const legs = clay.empty()
  const level = beyond([0, 0.012, 0], [0, 1, 0])
  legs.work((_, x, y, z) => Math.max(bell(hipR, kneeR, footR, -0.075)(x, y, z), level(x, y, z)))
  const second = clay
    .empty()
    .work((_, x, y, z) => Math.max(bell(hipL, kneeL, footL, 0.01)(x, y, z), level(x, y, z)))
  legs.join(second, 0.05)
  clay.join(legs, 0.03)
  clay.settle()

  // The straight band that hangs between her legs to the ground.
  const band = clay.empty().work((_, x, y, z) => {
    const t = Math.max(0, Math.min(1, (waist[1] - y) / waist[1]))
    const middle = 0.055 + 0.03 * t
    const half = 0.032 + 0.018 * t
    const fold = 0.006 * Math.cos(((x - middle) / half) * Math.PI * 2.5)
    return Math.max(
      Math.abs(x - middle) - half,
      Math.abs(z - 0.055 + 0.02 * t) - 0.05 - fold,
      y - waist[1] + 0.1,
      0.01 - y,
    )
  })
  clay.join(band, 0.012)
  clay.settle()

  // The ovals on the thighs, the calves and the chest.
  const side: Vec = [0.12, 0, 1]
  const thighR: Vec = [(hipR[0] + kneeR[0]) / 2 - 0.015, 0.68, hipR[2] + 0.1]
  panel(clay, {
    ...{ middle: thighR, out: side, up: [0.06, 1, 0] },
    ...{ wide: 0.088, high: 0.215, lip: 0.012, deep: 0.012, pointed: 0.25 },
  })
  panel(clay, {
    ...{ middle: [(hipL[0] + kneeL[0]) / 2 + 0.1, 0.68, 0.0], out: [0.95, 0, 0.5], up: [0, 1, 0] },
    ...{ wide: 0.075, high: 0.215, lip: 0.011, deep: 0.011, pointed: 0.25 },
  })
  finish(clay, pose, waist)
  addHair(clay, head, {
    line: 0.05,
    end: 0.17,
    thick: 0.02,
    strands: 15,
    deep: 0.0022,
    full: 2,
    ears: true,
  })
  addBand(clay, head, 0.066, 0.012, 0.012, 0.009)
  drawEyes(clay, head)
  return clay
}

function finish(clay: Clay, pose: Pose, waist: Vec): void {
  const near: Vec = [0, 0, -1]
  const start = (x: number, y: number): Vec => [x, y, 0.54]
  const line = (points: readonly (readonly [number, number])[], way: Vec = near): Vec[] =>
    onto(clay, curve(points.map(([x, y]) => start(x, y))), way)
  // A thick belt that falls from her back to her front.
  const back = waist[0] - 0.14
  seam(
    clay,
    line([
      [back, waist[1] + 0.06],
      [waist[0], waist[1] + 0.02],
      [waist[0] + 0.14, waist[1] - 0.05],
    ]),
    0.018,
    0.011,
  )
  // Two long drops of cloth hang over her chest.
  const shoulder = pose.at('upperarm01.R')
  const [x, y] = [shoulder[0], shoulder[1]]
  for (const [dx, long, wide] of [
    [0.02, 0.3, 0.032],
    [0.115, 0.44, 0.024],
  ] as const)
    seam(
      clay,
      line([
        [x + dx - wide, y + 0.02],
        [x + dx - wide * 1.1, y - long * 0.6],
        [x + dx, y - long],
        [x + dx + wide * 1.1, y - long * 0.6],
        [x + dx + wide, y + 0.02],
      ]),
      0.011,
      0.009,
    )
}
