import type { Box, Clay } from '../../clay.ts'
import { crumple } from '../../cloth.ts'
import { Wall, type Joint, type Spot } from '../../wall.ts'
import { addHead, addPerson, handOf, turnBy } from './people.ts'

/** The beginning of the story: the horse breaks away, people rise and hold empty banners above them. */
export function risingGroup(cell: number, box?: Box): Clay {
  const wall = new Wall(cell, [39.4, 1.6], [47.95, 8.4], box)
  addHorse(wall)
  addLifter(wall)
  addThrower(wall)
  addFallen(wall)
  addWoman(wall)
  addStriding(wall)
  return wall.clay
}

function addHorse(wall: Wall): void {
  const body: Spot[] = [
    ...([
      [46.9, 6.3],
      [47.35, 6.35],
      [47.45, 5.8],
      [47.32, 5.1],
      [47.2, 4.5],
    ] as const),
    ...([
      [46.85, 4.05],
      [46.1, 3.65],
      [45.2, 3.45],
      [44.4, 3.5],
      [43.85, 4.0],
    ] as const),
    ...([
      [43.72, 4.6],
      [44.05, 5.1],
      [44.7, 4.95],
      [45.4, 4.85],
      [46.1, 5.3],
      [46.65, 5.6],
    ] as const),
  ]
  wall.plate(body, { out: 0.3, round: 0.26 })
  wall.limb([
    ...([
      [46.6, 4.9, 0.24, 0.5],
      [46.98, 5.5, 0.26, 0.34],
      [47.12, 6.1, 0.26, 0.25],
    ] as const),
    ...([
      [47.02, 6.6, 0.26, 0.2],
      [46.82, 6.92, 0.28, 0.17],
    ] as const),
  ])
  // His head is thrown up, with an open mouth.
  wall.limb([
    [46.9, 6.95, 0.28, 0.17],
    [46.66, 7.06, 0.3, 0.13],
    [46.38, 7.27, 0.3, 0.075],
  ])
  wall.limb(
    [
      [46.68, 6.95, 0.28, 0.09],
      [46.5, 7.02, 0.28, 0.06],
      [46.37, 7.1, 0.28, 0.04],
    ],
    0.03,
  )
  wall.limb(
    [
      [47.0, 7.0, 0.3, 0.06],
      [47.04, 7.12, 0.3, 0.02],
    ],
    0.03,
  )
  wall.egg([46.74, 7.08, 0.42], [0.04, 0.035, 0.04], 0.015)
  for (const [x, y, size] of [
    ...([
      [47.2, 6.74, 0.13],
      [47.36, 6.5, 0.15],
      [47.5, 6.18, 0.13],
    ] as const),
    ...([
      [47.5, 5.9, 0.16],
      [47.46, 5.58, 0.13],
    ] as const),
  ])
    wall.egg([x, y, 0.22], [size, size * 1.2, 0.14], 0.05)
  const legs: readonly (readonly Joint[])[] = [
    [
      ...([
        [46.6, 4.72, 0.4, 0.2],
        [47.05, 4.7, 0.42, 0.14],
        [47.42, 4.62, 0.4, 0.1],
      ] as const),
      ...([
        [47.5, 4.2, 0.36, 0.08],
        [47.35, 3.9, 0.34, 0.07],
        [47.05, 3.62, 0.32, 0.09],
      ] as const),
      [46.96, 3.72, 0.32, 0.05],
    ],
    [
      [46.7, 4.45, 0.3, 0.2],
      [47.1, 4.45, 0.3, 0.12],
      [47.4, 4.25, 0.28, 0.07],
      [47.32, 3.98, 0.26, 0.06],
    ],
  ]
  for (const leg of legs) wall.limb(leg, 0.06)
}

/** One lifts a stone over his head with crossed arms. */
function addLifter(wall: Wall): void {
  wall.plate(
    [
      ...([
        [43.44, 7.2],
        [43.58, 7.85],
        [43.75, 8.14],
        [44.1, 8.12],
        [44.62, 7.96],
      ] as const),
      ...([
        [45.1, 7.42],
        [44.78, 6.86],
        [44.62, 7.1],
        [44.02, 7.1],
        [43.75, 7.0],
      ] as const),
    ],
    { out: 0.22, round: 0.08, sharp: true },
  )
  const body: Spot[] = [
    ...([
      [43.82, 6.5],
      [44.25, 6.55],
      [44.68, 6.5],
      [44.72, 5.6],
      [44.72, 4.8],
    ] as const),
    ...([
      [44.3, 4.7],
      [43.94, 4.9],
      [43.88, 5.7],
    ] as const),
  ]
  wall.plate(body, { out: 0.28, round: 0.2 })
  addHead(
    wall,
    { kind: 'bald', at: [44.23, 6.66, 0.34], size: 1.75, turn: turnBy(4, -20) },
    [44.24, 6.3, 0.24],
  )
  wall.limb([
    ...([
      [43.96, 6.2, 0.16, 0.14],
      [43.86, 6.85, 0.3, 0.12],
      [43.94, 7.18, 0.36, 0.1],
    ] as const),
    [44.34, 7.66, 0.38, 0.08],
  ])
  wall.limb([
    ...([
      [44.56, 6.2, 0.16, 0.14],
      [44.66, 6.85, 0.3, 0.12],
      [44.58, 7.2, 0.32, 0.1],
    ] as const),
    [44.2, 7.54, 0.34, 0.08],
  ])
  wall.put(handOf('flat'), { at: [44.3, 7.62, 0.4], size: 1.6, turn: turnBy(0, 0, -38) })
  wall.put(handOf('flat'), {
    at: [44.24, 7.5, 0.34],
    size: 1.6,
    turn: turnBy(0, 0, 44),
    mirrored: true,
  })
}

/** One holds his arms over his head, and two others throw their weight against the horse. */
function addThrower(wall: Wall): void {
  wall.limb([
    ...([
      [45.95, 5.0, 0.36, 0.3],
      [45.72, 4.5, 0.42, 0.3],
      [45.4, 3.95, 0.42, 0.28],
    ] as const),
    [45.0, 3.5, 0.4, 0.28],
  ])
  addHead(
    wall,
    { kind: 'man', at: [46.0, 5.42, 0.46], size: 1.85, turn: turnBy(-14, 8, 10) },
    [45.94, 5.05, 0.36],
  )
  wall.limb([
    ...([
      [45.68, 4.9, 0.42, 0.16],
      [45.5, 5.35, 0.48, 0.13],
      [45.6, 5.72, 0.52, 0.11],
    ] as const),
    [45.82, 5.98, 0.5, 0.09],
  ])
  wall.limb([
    ...([
      [46.22, 4.95, 0.42, 0.16],
      [46.34, 5.4, 0.48, 0.12],
      [46.28, 5.68, 0.54, 0.1],
    ] as const),
    [45.9, 5.72, 0.58, 0.08],
  ])
  wall.put(handOf('fist'), { at: [45.82, 5.95, 0.5], size: 1.7, turn: turnBy(0, 0, -20) })
  // The one on the left pulls with both arms.
  wall.limb([
    [44.05, 4.65, 0.38, 0.2],
    [44.2, 4.1, 0.42, 0.24],
    [44.45, 3.5, 0.42, 0.28],
  ])
  addHead(wall, { kind: 'man', at: [44.08, 4.88, 0.48], size: 1.45, turn: turnBy(48, 14, -12) })
  wall.limb([
    [44.2, 4.6, 0.46, 0.13],
    [44.7, 4.82, 0.52, 0.1],
    [45.25, 4.98, 0.5, 0.075],
  ])
  wall.limb([
    [43.95, 5.05, 0.34, 0.13],
    [44.45, 5.14, 0.38, 0.1],
    [45.05, 5.04, 0.4, 0.075],
  ])
  wall.put(handOf('fist'), { at: [45.2, 4.97, 0.5], size: 1.5, turn: turnBy(0, 0, -80) })
  for (const [x, lean] of [
    [44.7, 0.2],
    [44.95, 0.28],
    [45.15, 0.35],
  ] as const)
    wall.line(
      [
        [x, 4.5],
        [x - lean * 0.6, 4.05],
        [x - lean, 3.7],
      ],
      0.07,
      -0.045,
    )

  // The large man below them all, on one knee.
  const cloak: Spot[] = [
    ...([
      [44.05, 3.5],
      [44.6, 3.65],
      [45.3, 3.62],
      [45.95, 3.6],
      [46.5, 3.24],
    ] as const),
    ...([
      [46.62, 3.0],
      [46.4, 2.58],
      [45.5, 2.56],
      [44.9, 2.72],
      [45.2, 2.08],
    ] as const),
    ...([
      [45.04, 1.84],
      [44.42, 1.84],
      [43.95, 2.3],
      [43.74, 2.72],
      [43.9, 3.15],
    ] as const),
  ]
  wall.plate(cloak, { out: 0.36, round: 0.3 })
  wall.limb([
    ...([
      [45.0, 3.15, 0.42, 0.32],
      [45.7, 3.24, 0.48, 0.3],
      [46.38, 3.05, 0.48, 0.22],
    ] as const),
    ...([
      [46.5, 2.55, 0.44, 0.16],
      [46.52, 2.05, 0.4, 0.11],
    ] as const),
  ])
  wall.limb([
    [46.5, 1.98, 0.4, 0.11],
    [46.75, 1.92, 0.42, 0.085],
    [46.98, 1.86, 0.4, 0.05],
  ])
  wall.limb([
    [44.3, 3.0, 0.4, 0.28],
    [44.25, 2.55, 0.42, 0.24],
    [44.75, 2.05, 0.36, 0.2],
  ])
  crumple(wall.clay, {
    region: (x, y) => Math.max(43.7 - x, x - 46.3, 1.9 - y, y - 4.4),
    ...({ way: [0.5, 1, 0], every: 0.13, long: 0.8, deep: 0.024 } as const),
  })
}

/** The one who has already fallen, on a broken board. */
function addFallen(wall: Wall): void {
  wall.plate(
    [
      [43.04, 4.22],
      [43.72, 4.36],
      [43.8, 4.08],
      [43.06, 4.08],
    ],
    {
      ...{ out: 0.28, round: 0.05, sharp: true },
    },
  )
  wall.plate(
    [
      [43.26, 4.08],
      [44.0, 4.08],
      [44.0, 3.2],
      [43.36, 3.34],
    ],
    {
      ...{ out: 0.16, round: 0.05, sharp: true },
    },
  )
  addHead(wall, { kind: 'man', at: [43.6, 3.8, 0.26], size: 1.45, turn: turnBy(-20, 10, 30) })
  wall.limb([
    [43.35, 3.8, 0.2, 0.08],
    [43.4, 3.45, 0.24, 0.09],
    [43.95, 3.3, 0.28, 0.1],
  ])
}

/** She stands up from her knees and lifts a banner. */
function addWoman(wall: Wall): void {
  wall.plate(
    [
      [39.62, 2.0],
      [41.74, 2.0],
      [41.74, 1.84],
      [39.62, 1.84],
    ],
    {
      ...{ out: 0.34, round: 0.05, sharp: true },
    },
  )
  const robe: Spot[] = [
    ...([
      [40.12, 5.75],
      [40.5, 5.86],
      [40.9, 5.78],
      [40.98, 5.0],
      [41.0, 4.2],
    ] as const),
    ...([
      [41.05, 3.5],
      [41.3, 3.1],
      [41.54, 2.82],
      [41.5, 2.4],
      [41.64, 2.0],
    ] as const),
    ...([
      [41.0, 1.98],
      [40.75, 2.6],
      [40.24, 2.6],
      [40.18, 2.0],
      [39.94, 2.0],
    ] as const),
    ...([
      [39.9, 2.7],
      [39.84, 3.2],
      [40.02, 3.75],
      [40.28, 4.15],
      [40.24, 5.0],
    ] as const),
  ]
  wall.plate(robe, { out: 0.3, round: 0.24 })
  wall.egg([40.42, 3.5, 0.22], [0.42, 0.6, 0.2], 0.18)
  wall.egg([41.26, 2.66, 0.2], [0.24, 0.34, 0.22], 0.14)
  crumple(wall.clay, {
    region: (x, y) => Math.max(39.7 - x, x - 41.7, 2.05 - y, y - 5.5),
    ...({ way: [0.05, 1, 0], every: 0.12, long: 1, deep: 0.022 } as const),
  })
  addHead(
    wall,
    { kind: 'woman', at: [40.48, 6.14, 0.34], size: 1.85, turn: turnBy(6, 4) },
    [40.5, 5.76, 0.24],
  )
  wall.limb([
    [40.26, 5.6, 0.18, 0.13],
    [40.14, 6.3, 0.3, 0.115],
    [40.1, 6.9, 0.3, 0.1],
    [40.1, 7.16, 0.28, 0.085],
  ])
  wall.limb([
    [40.82, 5.6, 0.18, 0.13],
    [40.86, 6.1, 0.26, 0.12],
    [40.84, 6.5, 0.24, 0.1],
  ])
  wall.put(handOf('fist'), { at: [40.1, 7.14, 0.3], size: 1.9, turn: turnBy(0) })
}

/** The one who strides out and pushes the others forward. */
function addStriding(wall: Wall): void {
  addPerson(
    wall,
    {
      size: 2.95,
      hip: [42.06, 4.02, 0.34],
      long: [0.98, 0.94, 0.97],
      shirt: true,
      arms: {
        R: { wrist: [41.46, 7.14, 0.34], elbow: [-1, -0.3, -0.3], hand: 'fist', palm: [0, 0, 1] },
        L: { wrist: [44.0, 5.56, 0.34], elbow: [0, -1, 0], hand: 'flat', palm: [0, 0, 1] },
      },
      legs: {
        R: { ankle: [40.78, 2.16, 0.34], knee: [-1, 1, 0.3], toes: [-0.9, 0, 0.3] },
        L: { ankle: [44.02, 2.12, 0.26], knee: [0.3, 1, 0.1], toes: [0.8, -0.8, 0.2] },
      },
    },
    { kind: 'man', at: [42.0, 5.95, 0.5], size: 2.4, turn: turnBy(-38, 2) },
  )
}
