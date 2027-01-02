import type { Clay } from './clay.ts'
import { bar, beyond, both, curve, either, type Region } from './cloth.ts'
import type { Pose, Side } from './pose.ts'
import { add, mix, scale, type Vec } from './vector.ts'

/** Trousers and shoes for a man of about 1.75 m. `toes` says where each foot points, and `wide` how wide the legs are. */
export function addTrousers(
  clay: Clay,
  pose: Pose,
  toes: Readonly<Record<Side, Vec>>,
  wide = 1,
): void {
  const leg = (side: Side): Region => {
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
      ]).map(
        (p) =>
          [...p, wide * (0.092 + 0.034 * Math.min(1, Math.max(0, (p[1] - 0.25) / 0.6)))] as const,
      ),
    )
  }
  const shoe = (side: Side, way: Vec): Region => {
    const foot = pose.at(`foot.${side}`)
    const toe = add(foot, scale(way, 0.18))
    // Narrow trousers go with narrow shoes.
    const size = 0.5 + 0.5 * wide
    return bar([
      [foot[0], 0.05 * size, foot[2] - 0.01, 0.05 * size],
      [(foot[0] + toe[0]) / 2, 0.046 * size, (foot[2] + toe[2]) / 2, 0.052 * size],
      [toe[0], 0.036 * size, toe[2], 0.04 * size],
    ])
  }
  // His feet are in his shoes, so nothing of the skin is left below the ankles.
  clay.work((d, _, y) => Math.max(d, 0.12 - y))
  const cloth = either(leg('R'), leg('L'))
  const shoes = either(shoe('R', toes.R), shoe('L', toes.L))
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

/** The sleeve of a jacket: wide at the shoulder, and narrow at the wrist. */
export function sleeve(pose: Pose, side: Side): Region {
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
