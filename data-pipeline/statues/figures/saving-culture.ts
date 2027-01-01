import { person } from '../body.ts'
import { Clay } from '../clay.ts'
import { curls } from '../hair.ts'
import { bolder, cutOut, reshaped, shifted, together } from '../parts.ts'
import { Pose, type Side } from '../pose.ts'
import { rounder, type Quads } from '../rounder.ts'
import { SEAL } from './seal.ts'
import { add, mix, scale, sub, unit, type Vec } from '../vector.ts'

/**
 * إنقاذ الثقافة: a man with one left arm and four right arms pushes against the falling seal. Metres from the middle
 * of the seal, above the steps and towards the viewer, who sees his back. The seal is the same as in the game, and
 * the places of hands and feet come from the photos in docs/research/landmark-models.md.
 */

/** He is 2.5 times as large as a living man, with a long back and short legs. */
const SIZE = { all: 2.5, back: 1.3, legs: 0.86 } as const
const HIPS: Vec = [3.86, 0.66, 0.05]

export const SAVING_BODY = {
  'macrodetails/caucasian-male-young': 1,
  'macrodetails/universal-male-young-maxmuscle-averageweight': 0.45,
  'macrodetails/universal-male-young-maxmuscle-minweight': 0.85,
  'macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions': 0.9,
  'torso/torso-muscle-dorsi-incr': 1,
  'torso/torso-vshape-incr': 0.7,
  'buttocks/buttocks-volume-decr': 1,
} as const

/** A place on the seal: 0 degrees looks at the viewer and 90 at the man. `along` is metres from its lower end. */
function onSeal(degrees: number, along: number, out: number) {
  const [c, s] = [Math.cos(SEAL.lean), Math.sin(SEAL.lean)]
  const angle = (degrees * Math.PI) / 180
  const [aside, front] = [Math.sin(angle), Math.cos(angle)]
  const reach = SEAL.radius + out
  const place: Vec = [
    SEAL.right + s * along + c * aside * reach,
    SEAL.up + c * along - s * aside * reach,
    front * reach,
  ]
  const away: Vec = [c * aside, -s * aside, front]
  const towardsViewer: Vec = [-c * front, s * front, aside]
  return { place, away, up: [s, c, 0] as Vec, towardsViewer }
}

export function savingCulture(cell: number): Clay {
  const body = person(SAVING_BODY)
  const height = (bone: string): number =>
    body.bones.find(({ name }) => name === bone)?.head[1] ?? 0
  const [hip, shoulder] = [height('upperleg01.L'), height('upperarm01.L')]
  const back = shoulder - hip
  const man = reshaped(body, ([x, y, z]) => {
    const long =
      y < hip
        ? (y - hip) * SIZE.legs
        : y < shoulder
          ? (y - hip) * SIZE.back
          : back * SIZE.back + (y - shoulder)
    return [x * SIZE.all, long * SIZE.all, z * SIZE.all]
  })

  /** He looks away from the viewer, turns his chest to the seal and leans on it. */
  const leaning = (): Pose =>
    new Pose(man)
      .turn('root', [0, 1, 0], 215)
      .turn('root', [0, 0, 1], 28)
      .bend(['spine05', 'spine04', 'spine03', 'spine02', 'spine01'], [0, 0, 1], 18)
      .bend(['spine03', 'spine02', 'spine01'], [-0.66, 0.75, 0], 14)

  const main = leaning()
  const offset = sub(HIPS, main.at('root'))
  const here = (place: Vec): Vec => sub(place, offset)
  const forward: Vec = [-0.9, 0, -0.35]
  main.leg('L', here([3.5, -0.38, -0.2]), [-0.85, 0.25, -0.5]).foot('L', forward, [0, -1, 0])
  main.leg('R', here([4.72, -0.78, 0.7]), [-0.5, 0.3, -0.8]).foot('R', forward, [0, -1, 0])
  const neck = ['neck01', 'neck02', 'neck03', 'head']
  main.bend(neck, [0, 0, 1], 14).bend(neck, [0.75, 0.66, 0], 30)

  const [right, left] = (['R', 'L'] as const).map((side) =>
    add(main.at(`upperarm01.${side}`), offset),
  ) as [Vec, Vec]
  const outwards = unit(sub(right, left))
  const elbowRight = add(outwards, scale([-0.72, -0.3, -0.62], 0.3))
  const elbowLeft = add(scale(outwards, -0.6), [0.1, -0.9, 0])

  /** Lays a hand flat on the seal. `slanted` lets the fingers point towards the viewer instead of up. */
  const press = (
    pose: Pose,
    side: Side,
    [degrees, along, slanted]: readonly [number, number, number],
    elbow: Vec,
    move: Vec,
  ): void => {
    const { place, away, up, towardsViewer } = onSeal(degrees, along, 0.1)
    const way = unit(add(scale(up, 1 - slanted), scale(towardsViewer, slanted)))
    const wrist = add(add(place, scale(way, -0.2)), scale(away, 0.07))
    pose.arm(side, sub(wrist, move), elbow)
    pose.hand(side, add(way, scale(away, 0.12)), scale(away, -1))
    const mirror = side === 'L' ? -1 : 1
    const spread = [-16, 9, 2, -6, -15] as const
    spread.forEach((degree, i) => {
      pose.finger(side, i + 1, i === 0 ? [-6, -5, 0] : [-4, 3, 2], degree * mirror * (i ? 1 : -1))
    })
  }
  press(main, 'L', [62, 0.48, 0.55], elbowLeft, offset)
  press(main, 'R', [68, 3.05, 0.1], elbowRight, offset)

  // The other three right arms begin between his shoulders.
  const arms = (
    [
      [0.16, 66, 2.42],
      [0.33, 64, 1.95],
      [0.5, 62, 1.4],
    ] as const
  ).map(([share, degrees, along]) => {
    const pose = leaning()
    const start = add(mix(right, left, share), [0, 0.02, 0.02])
    const move = sub(start, pose.at('upperarm01.R'))
    press(pose, 'R', [degrees, along, 0.1], elbowRight, move)
    const bones = /^(upperarm|lowerarm|wrist|metacarpal|finger).*\.R$/
    return shifted(cutOut(man, pose.corners(), bones, 0.5), move)
  })

  const strong = (part: Quads): Quads => bolder(bolder(rounder(part), 250, 0.5), 25, 0.9)
  const clay = new Clay([0.5, -1.05, -1.5], [5.1, 4.7, 1.6], cell)
  const extra = clay.empty().cast(together(arms.map(strong)))
  clay.cast(strong(shifted({ corners: main.corners(), quads: man.quads }, offset)))
  const middle = mix(right, left, 0.35)
  clay.join(extra, (x, y, z) => {
    const away = Math.hypot(x - middle[0], y - middle[1], z - middle[2])
    return 0.17 * Math.min(1, Math.max(0, (0.95 - away) / 0.3))
  })
  clay.soften(0.06, (x, y, z) => {
    const away = Math.hypot(x - middle[0], y - middle[1], (z - middle[2]) * 0.6)
    return Math.min(1, Math.max(0, (0.55 - away) / 0.3)) * 0.8
  })
  const [base, tip] = [add(main.at('head'), offset), add(main.end('head'), offset)]
  const face = unit(sub(add(main.at('eye.L'), offset), base))
  const crown = mix(base, tip, 0.55)
  const up = unit(sub(tip, base))
  curls(
    clay,
    crown,
    0.34,
    up,
    unit(sub(face, scale(up, face[0] * up[0] + face[1] * up[1] + face[2] * up[2]))),
  )
  return clay
}
