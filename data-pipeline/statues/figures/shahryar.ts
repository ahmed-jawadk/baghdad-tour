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
import { addHair, closeMouth, drawEyes, Head } from '../head.ts'
import { reshaped } from '../parts.ts'
import { Pose } from '../pose.ts'
import { rounder } from '../rounder.ts'
import { add, cross, mix, scale, sub, unit, type Vec } from '../vector.ts'

export const SHAHRYAR_BODY = {
  'macrodetails/caucasian-male-young': 1,
  'macrodetails/universal-male-young-averagemuscle-averageweight': 1,
  'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions': 0.8,
  'nose/nose-scale-vert-incr': 0.5,
  'nose/nose-scale-depth-incr': 0.4,
  'eyes/l-eye-scale-incr': 1,
  'eyes/r-eye-scale-incr': 1,
  'chin/chin-width-incr': 0.4,
} as const

/** Zero is the middle of the bench, at its top. */
const SEAT: Vec = [0.1, 0.13, 0]
/** The round cushion below his arm. */
const CUSHION = { radius: 0.115, from: -0.2, to: 0.27 } as const

const WHOLE: Box = [
  [-0.8, -0.4, -0.5],
  [0.8, 1.0, 0.72],
]

/** He lies on his bench and listens to شهرزاد, who stands on the left in the picture. Metres for a man of 1.75 m. */
export function shahryar(cell: number, box: Box = WHOLE): Clay {
  const body = person(SHAHRYAR_BODY)
  const man = reshaped(body, ([x, y, z]): Vec => [x, y * (y < 0.26 ? 0.94 : 1), z])
  const pose = new Pose(man)
  // He looks to the left, leans back to the right and turns his chest a little to the viewer.
  pose.turn('root', [0, 1, 0], -62).turn('root', [0, 0, 1], -40)
  const spine = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01']
  pose.bend(spine, [0, 0, 1], 8).bend(spine, [0, 1, 0], 12)
  const offset = sub(SEAT, pose.at('root'))
  const here = (place: Vec): Vec => sub(place, offset)
  const neck = ['neck01', 'neck02', 'neck03', 'head']
  pose.bend(neck, [0, 0, 1], 30).bend(neck, [0, 1, 0], -22)
  // One foot is on the bench, and the other leg hangs over its edge.
  pose.leg('R', here([-0.4, 0.085, -0.13]), [-0.5, 1, 0]).foot('R', [-1, 0, 0.15], [0, -1, 0])
  pose
    .leg('L', here([-0.29, -0.24, 0.44]), [-0.7, 0.8, 0.5])
    .foot('L', [-0.95, -0.05, 0.35], [0, -1, 0])
  const at = (bone: string): Vec => add(pose.at(bone), offset)
  // A hand lies on the raised knee, and the other arm rests on the cushion.
  const knee = at('lowerleg01.R')
  pose.arm('R', here(add(knee, [0.1, 0.09, 0.0])), [0.3, -0.5, -1], 0.35)
  pose.hand('R', [-0.95, -0.3, 0.05], [-0.2, -0.97, 0])
  pose.arm('L', here([0.34, 0.17, 0.3]), [0.45, -1, -0.1], 0.15)
  pose.hand('L', [-0.5, -0.72, 0.48], [-0.72, -0.1, -0.68])
  for (const side of ['L', 'R'] as const)
    for (const finger of [1, 2, 3, 4, 5])
      pose.finger(
        side,
        finger,
        finger === 1 ? [8, 10, 8] : [14 + finger * 2, 22, 14],
        (finger - 3) * (side === 'L' ? 4 : -4),
      )

  const corners = pose.corners().map((v, i) => v + (offset[(i % 3) as 0] ?? 0))
  const clay = new Clay(...box, cell).cast(rounder({ corners, quads: man.quads }))
  const head = new Head(pose, offset)
  closeMouth(clay, head, pose, offset)

  const soft = clay.under(0.028)
  const [hipR, hipL, kneeL] = [at('upperleg01.R'), at('upperleg01.L'), at('lowerleg01.L')]
  const [footR, footL] = [at('foot.R'), at('foot.L')]
  const neckAt = at('neck01')
  const up = unit(sub(neckAt, at('spine05')))
  const forearm = (side: 'L' | 'R'): Region => {
    const [elbow, wrist] = [at(`lowerarm01.${side}`), at(`wrist.${side}`)]
    const start = mix(elbow, wrist, side === 'L' ? 0.42 : 0.5)
    return bar([
      [...start, 0.09],
      [...wrist, 0.1],
      [...at(`finger3-3.${side}`), 0.13],
    ])
  }
  const skinOnly = either(forearm('L'), forearm('R'))
  // His chin comes below the collar, because he looks down to her.
  const skull = ball(head.place(0, -0.02, -0.06), [0.15, 0.165, 0.15])
  const below = both(
    beyond(add(neckAt, scale(up, 0.035)), scale(up, -1)),
    (x, y, z) => -skull(x, y, z),
  )
  const clothed: Region = both(below, (x, y, z) => -skinOnly(x, y, z))
  // Shirt and trousers, and wide trouser legs with a cuff above the slippers.
  dress(clay, soft, 0.008, clothed)
  const leg = (hip: Vec, kneeAt: Vec, foot: Vec): Region => {
    const end = mix(kneeAt, foot, 0.86)
    return bar([
      [...mix(hip, kneeAt, 0.1), 0.1],
      [...mix(hip, kneeAt, 0.7), 0.088],
      [...kneeAt, 0.075],
      [...mix(kneeAt, foot, 0.4), 0.079],
      [...end, 0.066],
    ])
  }
  const legs = clay
    .empty()
    .work((_, x, y, z) =>
      Math.min(leg(hipR, knee, footR)(x, y, z), leg(hipL, kneeL, footL)(x, y, z)),
    )
  clay.join(legs, 0.02)
  const slipper = (foot: Vec, way: Vec): Region => {
    const toe = add(foot, scale(unit(way), 0.17))
    return bar([
      [foot[0] + 0.02, foot[1] - 0.035, foot[2], 0.047],
      [...mix(foot, toe, 0.55), 0.045].map((v, i) => (i === 1 ? v - 0.035 : v)) as unknown as [
        number,
        number,
        number,
        number,
      ],
      [toe[0], toe[1] - 0.045, toe[2], 0.026],
    ])
  }
  const shoes = clay
    .empty()
    .work((_, x, y, z) =>
      Math.min(
        slipper(footR, [-1, 0, 0.15])(x, y, z),
        slipper(footL, [-0.95, -0.05, 0.35])(x, y, z),
      ),
    )
  clay.join(shoes, 0.008)
  clay.settle()

  // His long coat lies over both thighs and is open in front.
  const coat = clay.under(0.02)
  const thigh = (hip: Vec, kneeAt: Vec, far: number): Region =>
    bar([
      [...hip, 0.17],
      [...mix(hip, kneeAt, far), 0.14],
    ])
  const skirts = either(thigh(hipR, knee, 0.5), thigh(hipL, kneeL, 0.72))
  dress(clay, coat, 0.017, skirts, 0.004)
  const middle = mix(at('breast.L'), at('breast.R'), 0.5)
  const across = unit(sub(at('upperleg01.L'), at('upperleg01.R')))
  const front = unit(cross(across, up))
  // Between the two edges of the jacket you see the shirt with its two rows of buttons.
  const open: Region = (x, y, z) => {
    const from = sub([x, y, z], middle)
    const aside = Math.abs(from[0] * across[0] + from[1] * across[1] + from[2] * across[2])
    const ahead = from[0] * front[0] + from[1] * front[1] + from[2] * front[2]
    const high = from[0] * up[0] + from[1] * up[1] + from[2] * up[2]
    return Math.max(aside - 0.05 - Math.max(0, high) * 0.12, -ahead)
  }
  const torso = both(
    below,
    (x, y, z) => -open(x, y, z),
    (x, y, z) => -skinOnly(x, y, z),
    beyond(at('spine05'), up),
  )
  dress(clay, coat, 0.016, torso, 0.003)
  addDetails()
  addHair(clay, head, {
    line: 0.055,
    end: 0.115,
    thick: 0.026,
    strands: 17,
    deep: 0.004,
    full: 3,
    ears: true,
  })
  drawEyes(clay, head)
  return clay

  function addDetails(): void {
    const on = (aside: number, high: number): Vec[] => {
      const start = add(add(add(middle, scale(across, aside)), scale(up, high)), scale(front, 0.25))
      return onto(clay, [start], scale(front, -1))
    }
    for (const side of [-1, 1]) {
      const edge = [0.13, 0.08, 0.02, -0.06, -0.14, -0.2].flatMap((high) =>
        on(side * (0.056 + Math.max(0, high) * 0.12), high),
      )
      seam(clay, curve(edge, 6), 0.012, 0.008)
      for (const high of [0.1, 0.045, -0.01, -0.065, -0.12]) {
        const [spot] = on(side * 0.022, high)
        if (!spot) continue
        const button = ball(spot, [0.0085, 0.0085, 0.0085])
        clay.work(
          (d, x, y, z) => Math.min(d, button(x, y, z)),
          add(spot, [-0.03, -0.03, -0.03]),
          add(spot, [0.03, 0.03, 0.03]),
        )
      }
    }
    // A collar that stands around his neck.
    const ring = Array.from({ length: 33 }, (_, i): Vec => {
      const angle = (i / 32) * Math.PI * 2
      const out = add(scale(front, Math.cos(angle) * 0.07), scale(across, Math.sin(angle) * 0.066))
      return add(
        add(neckAt, scale(up, 0.035 - 0.02 * Math.cos(angle))),
        add(out, scale(front, 0.012)),
      )
    })
    const collar = bar(ring.map((p) => [...p, 0.011] as const))
    clay.work(
      (d, x, y, z) => Math.min(d, collar(x, y, z)),
      add(neckAt, [-0.2, -0.2, -0.2]),
      add(neckAt, [0.2, 0.2, 0.2]),
    )
    for (const [kneeAt, foot, out] of [
      [knee, footR, [-0.55, 0.25, 0.8]],
      [kneeL, footL, [-0.75, 0.2, 0.65]],
    ] as const) {
      const cuff = mix(kneeAt, foot, 0.86)
      const way = unit(sub(foot, kneeAt))
      const side = unit([way[1], -way[0], 0])
      const other: Vec = [
        way[1] * side[2] - way[2] * side[1],
        way[2] * side[0] - way[0] * side[2],
        way[0] * side[1] - way[1] * side[0],
      ]
      const band = bar(
        Array.from({ length: 25 }, (_, i) => {
          const angle = (i / 24) * Math.PI * 2
          return [
            ...add(
              cuff,
              add(scale(side, Math.cos(angle) * 0.064), scale(other, Math.sin(angle) * 0.064)),
            ),
            0.011,
          ] as const
        }),
      )
      clay.work(
        (d, x, y, z) => Math.min(d, band(x, y, z)),
        add(cuff, [-0.1, -0.1, -0.1]),
        add(cuff, [0.1, 0.1, 0.1]),
      )
      panel(clay, {
        ...{ middle: mix(kneeAt, foot, 0.36), out, up: scale(way, -1) },
        ...{ wide: 0.05, high: 0.12, lip: 0.007, deep: 0.007 },
      })
    }
    // The cushion, with a flower on its end.
    const { radius, from, to } = CUSHION
    const cx = at('lowerarm01.L')[0] + 0.03
    clay.work((d, x, y, z) => {
      const round = Math.hypot(x - cx, y - radius)
      const long = Math.max(from - z, z - to)
      const petals =
        long > -0.02 && z > 0
          ? 0.006 *
            Math.cos(Math.atan2(y - radius, x - cx) * 8) *
            Math.max(0, 1 - Math.abs(round - 0.045) / 0.03)
          : 0
      const cushion =
        Math.hypot(Math.max(round - radius + 0.02, 0), Math.max(long + 0.02, 0)) +
        Math.min(Math.max(round - radius + 0.02, long + 0.02), 0) -
        0.02
      return Math.min(d, cushion - petals)
    })
  }
}
