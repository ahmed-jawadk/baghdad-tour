import type { Ring } from '@/engine/city/build/lathe.ts'
import { Facade } from '../../kit/facade.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { smooth } from '../../kit/stuff.ts'

const STONE = smooth('#a5a5a0')
const LIGHT = smooth('#b4b4ae')
const DEEP = smooth('#7d7d78')

/** Metres from the middle of the passage to the middle of a bull. Its outer half stands against the wall. */
const ASIDE = 2

/**
 * A winged bull with the head of a man, about 3.7 m high with its base. It looks at the square, and its body runs back
 * along the passage. Simple round shapes: nobody can stand closer than the fence.
 */
export function addLamassu(model: Shaper, near: Shaper, side: number, front: number): void {
  const bull = model.at(side * ASIDE, front)
  const fine = near.at(side * ASIDE, front)
  bull.box([0, -1.3, 0.05], [1.05, 3.9, 0.35], LIGHT)
  // Chest, belly and the back of the body.
  bull.box([0, -1.35, 1.35], [0.78, 3.1, 1.05], STONE, { top: [0.82, 0.96], floor: true })
  bull.turned(
    [0, 0.18, 1.2],
    [
      [0, 0.3],
      [0.25, 0.44],
      [0.9, 0.46],
      [1.35, 0.36],
      [1.5, 0.2],
    ],
    14,
    STONE,
  )
  for (const [right, back] of [
    [-0.2, 0.28],
    [0.2, 0.28],
    [-0.24, -0.85],
    [0.24, -1.9],
    [-0.24, -2.6],
    [0.24, -2.6],
  ] as const) {
    const leg: readonly Ring[] = [
      [0, 0.17],
      [0.1, 0.17],
      [0.16, 0.1],
      [0.55, 0.11],
      [1.1, 0.19],
    ]
    bull.turned([right, back, 0.4], leg, 10, STONE)
  }
  // Head, square beard with curls, hair on both sides, and the high crown with horns.
  bull.turned(
    [0, 0.3, 2.6],
    [
      [0, 0.16],
      [0.14, 0.24],
      [0.32, 0.25],
      [0.5, 0.22],
    ],
    14,
    LIGHT,
  )
  bull.box([0, 0.5, 2.02], [0.34, 0.2, 0.72], STONE, { top: [1.1, 1], floor: true })
  for (const aside of [-0.3, 0.3])
    bull.box([aside, 0.22, 2.3], [0.18, 0.34, 0.6], STONE, { floor: true })
  bull.turned(
    [0, 0.28, 3.05],
    [
      [0, 0.28],
      [0.2, 0.27],
      [0.55, 0.24],
      [0.6, 0.27],
      [0.68, 0.26],
      [0.69, 0.02],
    ],
    14,
    LIGHT,
  )
  const face = new Facade(fine, [-0.3, 0.55], [0.3, 0.55])
  for (const aside of [0.21, 0.39]) face.box(aside, 2.9, -0.02, [0.09, 0.03, 0.035], DEEP)
  face.box(0.3, 2.78, -0.02, [0.06, 0.07, 0.15], LIGHT)
  face.box(0.3, 2.7, -0.02, [0.15, 0.05, 0.03], DEEP)
  for (let i = 0; i < 6; i++) face.box(0.3, 2.08 + i * 0.1, 0.05, [0.36, 0.025, 0.035], DEEP)
  for (const up of [3.1, 3.2])
    for (const aside of [-1, 1])
      fine.rod([aside * 0.27, 0.3, up], [aside * 0.06, 0.58, up + 0.06], 0.035, STONE, 5)

  addWing(model, near, side, front)
}

/** The wing rises from the shoulder along the passage: one slab with feathers in three rows. */
function addWing(model: Shaper, near: Shaper, side: number, front: number): void {
  const inner = side * (ASIDE - 0.44)
  const [from, to] = [
    [inner, front - 0.1],
    [inner, front - 2.9],
  ] as const
  // Seen from the passage, the right bull looks to the left, and the left one to the right.
  const ends = side > 0 ? ([to, from] as const) : ([from, to] as const)
  const [wall, fine] = [new Facade(model, ...ends), new Facade(near, ...ends)]
  const along = (share: number): number =>
    side > 0 ? wall.length * (1 - share) : wall.length * share
  const outline = [
    ...[
      [0.02, 1.75],
      [0.3, 1.55],
      [0.75, 2.05],
      [1, 2.85],
      [0.92, 3.25],
      [0.6, 3.2],
      [0.25, 2.85],
    ],
  ].flatMap(([share = 0, up = 0]) => [along(share), up])
  wall.raised([outline], -0.12, 0.06, LIGHT)
  for (const [low, high, count] of [
    [0.25, 0.45, 5],
    [0.48, 0.7, 5],
    [0.73, 0.94, 5],
  ] as const)
    for (let i = 0; i < count; i++) {
      const share = low + ((high - low) * i) / count
      const up = 1.75 + share * 0.9 + (i / count) * 0.35
      const [a, b] = [
        fine.place(along(share), up, 0.07),
        fine.place(along(share + 0.14), up + 0.42, 0.07),
      ]
      near.rod(a, b, 0.022, DEEP, 4)
    }
}
