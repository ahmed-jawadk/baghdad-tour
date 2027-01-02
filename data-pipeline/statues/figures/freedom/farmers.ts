import type { Box, Clay } from '../../clay.ts'
import { crumple } from '../../cloth.ts'
import { Wall, type Spot } from '../../wall.ts'
import { addHead, addPerson, handOf, turnBy } from './people.ts'

/** The worker with his hammer, a boy, the bull of ancient Iraq, and two farmers with one spade. */
export function farmersGroup(cell: number, box?: Box): Clay {
  const wall = new Wall(cell, [1.8, 1.9], [9, 7.6], box)
  addBull(wall)
  addFarmers(wall)
  addBoy(wall)
  addWorker(wall)
  return wall.clay
}

function addWorker(wall: Wall): void {
  addPerson(
    wall,
    {
      size: 2.8,
      hip: [3.36, 4.62, 0.22],
      long: [1.02, 1.08, 0.93],
      shirt: true,
      arms: {
        R: { wrist: [2.52, 4.5, 0.3], elbow: [-1, 0, -0.3], hand: 'fist', palm: [0.2, 0, -1] },
        L: { wrist: [3.98, 4.52, 0.3], elbow: [1, 0, -0.3], hand: 'fist', palm: [-0.2, 0, -1] },
      },
      legs: {
        R: { ankle: [2.72, 2.34, 0.16], knee: [-0.3, 0, 1], toes: [-0.2, -0.5, 0.8] },
        L: { ankle: [3.74, 2.32, 0.16], knee: [0.2, 0, 1], toes: [0.1, -0.5, 0.8] },
      },
    },
    { kind: 'man', at: [3.47, 6.65, 0.34], size: 2.75, turn: turnBy(28, 0, 0) },
  )
  // The hem of his shirt hides where the trousers begin.
  wall.plate(
    [
      [2.94, 5.3],
      [3.36, 5.45],
      [3.8, 5.3],
      [3.86, 4.34],
      [3.36, 4.28],
      [2.84, 4.34],
    ],
    {
      ...{ out: 0.43, round: 0.3, melt: 0.1 },
    },
  )
  wall.limb(
    [
      [2.34, 4.3, 0.46, 0.065],
      [3.2, 4.28, 0.5, 0.06],
      [4.1, 4.26, 0.46, 0.065],
    ],
    0.02,
  )
  wall.plate(
    [
      [3.98, 4.42],
      [4.24, 4.42],
      [4.24, 4.08],
      [3.98, 4.08],
    ],
    {
      ...{ out: 0.58, round: 0.05, sharp: true },
    },
  )
}

function addBoy(wall: Wall): void {
  // His shirt flies, and both legs disappear in it.
  const shirt: Spot[] = [
    ...([
      [4.7, 4.5],
      [5.05, 4.55],
      [5.38, 4.5],
      [5.5, 4.0],
      [5.76, 3.75],
    ] as const),
    ...([
      [5.74, 3.3],
      [5.66, 2.9],
      [5.54, 2.92],
      [5.44, 3.28],
      [4.95, 3.32],
    ] as const),
    ...([
      [4.42, 3.18],
      [4.02, 2.84],
      [3.92, 2.9],
      [4.28, 3.5],
      [4.58, 4.05],
    ] as const),
  ]
  addPerson(
    wall,
    {
      size: 2.05,
      hip: [5.03, 4.2, 0.1],
      yaw: 180,
      long: [1.02, 0.95, 0.9],
      shirt: true,
      arms: {
        L: { wrist: [4.4, 5.62, 0.16], elbow: [-1, -0.8, 0], hand: 'flat', palm: [1, 0, -0.3] },
        R: { wrist: [6.2, 5.36, 0.16], elbow: [0, -1, 0], hand: 'flat', palm: [0, -1, 0] },
      },
      above: 0.75,
    },
    { kind: 'man', at: [5.04, 5.66, 0.24], size: 1.75, turn: turnBy(165) },
  )
  wall.plate(shirt, { out: 0.2, round: 0.16, melt: 0.1 })
  wall.limb([
    [5.55, 3.7, 0.18, 0.15],
    [5.62, 3.2, 0.16, 0.11],
    [5.6, 2.92, 0.12, 0.06],
  ])
  wall.limb([
    [4.55, 3.75, 0.18, 0.16],
    [4.25, 3.25, 0.14, 0.11],
    [3.97, 2.9, 0.1, 0.05],
  ])
  wall.line(
    [
      [4.7, 3.95],
      [5.05, 3.78],
      [5.45, 3.9],
    ],
    0.06,
    -0.03,
  )
  wall.line(
    [
      [4.5, 3.6],
      [5.0, 3.5],
      [5.5, 3.55],
    ],
    0.06,
    -0.025,
  )
}

function addBull(wall: Wall): void {
  const body: Spot[] = [
    ...([
      [4.55, 6.75],
      [4.75, 7.12],
      [5.05, 7.33],
      [5.6, 7.21],
      [6.15, 7.17],
    ] as const),
    ...([
      [6.6, 7.26],
      [6.9, 7.35],
      [7.2, 7.15],
      [7.45, 6.7],
      [7.5, 6.0],
    ] as const),
    ...([
      [6.6, 5.88],
      [5.6, 5.92],
      [5.48, 5.56],
      [5.28, 5.56],
      [5.22, 5.92],
    ] as const),
    ...([
      [5.0, 5.98],
      [4.7, 6.1],
    ] as const),
  ]
  wall.plate(body, { out: 0.34, round: 0.3 })
  // The heavy neck, the ribs and the hip stand out.
  wall.egg([5.0, 6.72, 0.24], [0.34, 0.52, 0.2], 0.14, 12)
  wall.egg([6.85, 6.75, 0.2], [0.42, 0.5, 0.2], 0.16)
  wall.egg([5.9, 6.5, 0.16], [0.7, 0.45, 0.22], 0.2)
  crumple(wall.clay, {
    region: (x, y) => Math.max(5.25 - x, x - 7.3, 6.0 - y, y - 7.2),
    ...({ way: [0.06, 1, 0], every: 0.11, long: 0.8, deep: 0.018 } as const),
  })
  // His head hangs low and looks at the viewer.
  wall.limb([
    ...([
      [4.72, 6.68, 0.42, 0.2],
      [4.7, 6.4, 0.5, 0.18],
      [4.66, 6.08, 0.5, 0.13],
    ] as const),
    [4.64, 5.9, 0.48, 0.13],
  ])
  wall.limb([
    [4.62, 5.95, 0.2, 0.12],
    [4.6, 5.7, 0.16, 0.09],
    [4.55, 5.55, 0.12, 0.07],
  ])
  for (const side of [-1, 1]) {
    const x = 4.71
    wall.egg([x + side * 0.27, 6.52, 0.42], [0.13, 0.06, 0.05], 0.03, side * 15)
    wall.limb(
      [
        ...([
          [x + side * 0.14, 6.72, 0.46, 0.06],
          [x + side * 0.34, 6.74, 0.48, 0.05],
        ] as const),
        ...([
          [x + side * 0.52, 6.86, 0.5, 0.035],
          [x + side * 0.6, 7.02, 0.5, 0.02],
        ] as const),
      ],
      0.02,
    )
    wall.egg([x + side * 0.12, 6.46, 0.6], [0.035, 0.03, 0.04], 0.015)
    wall.egg([x - 0.04 + side * 0.05, 5.9, 0.6], [0.022, 0.02, 0.03], 0.01)
  }
}

function addFarmers(wall: Wall): void {
  // The second farmer stands behind, in a straight coat with a belt.
  wall.plate(
    [
      ...([
        [7.1, 6.1],
        [7.4, 6.28],
        [7.95, 6.34],
        [8.3, 6.15],
        [8.34, 5.4],
      ] as const),
      ...([
        [8.27, 4.0],
        [8.2, 3.0],
        [8.3, 2.6],
        [8.12, 2.22],
        [7.6, 2.24],
      ] as const),
      ...([
        [7.06, 2.26],
        [7.08, 3.2],
        [7.05, 4.6],
      ] as const),
    ],
    { out: 0.24, round: 0.1 },
  )
  addHead(
    wall,
    { kind: 'man', at: [7.72, 6.76, 0.3], size: 2.5, turn: turnBy(35) },
    [7.68, 6.3, 0.18],
  )
  for (const up of [5.25, 5.12, 5.0])
    wall.line(
      [
        [7.35, up],
        [7.8, up - 0.02],
        [8.25, up],
      ],
      0.035,
      -0.03,
    )
  // His arm is lifted to the top of the spade.
  wall.limb([
    ...([
      [8.1, 6.02, 0.1, 0.19],
      [8.45, 5.78, 0.24, 0.18],
      [8.68, 5.92, 0.28, 0.16],
    ] as const),
    ...([
      [8.55, 6.4, 0.34, 0.12],
      [8.36, 6.66, 0.38, 0.1],
    ] as const),
  ])
  wall.put(handOf('fist'), {
    ...{ at: [8.36, 6.66, 0.4], size: 2.5, turn: turnBy(180, 0, 30), mirrored: true },
  })

  // The first one steps forward, seen from the side, in a long shirt that he has tied up.
  wall.plate(
    [
      ...([
        [6.4, 6.05],
        [6.65, 6.24],
        [7.0, 6.2],
        [7.25, 5.85],
        [7.3, 5.1],
      ] as const),
      ...([
        [7.3, 4.5],
        [6.9, 4.4],
        [6.55, 4.45],
        [6.3, 4.1],
        [6.28, 4.7],
        [6.3, 5.4],
      ] as const),
    ],
    { out: 0.42, round: 0.3 },
  )
  addHead(
    wall,
    { kind: 'man', at: [7.14, 6.62, 0.46], size: 2.45, turn: turnBy(62, 4) },
    [6.98, 6.1, 0.3],
  )
  // His beard.
  wall.egg([7.26, 6.33, 0.5], [0.1, 0.16, 0.09], 0.06)
  wall.plate(
    [
      ...([
        [6.5, 4.62],
        [7.0, 4.66],
        [7.5, 4.52],
        [7.95, 4.22],
        [8.02, 4.02],
      ] as const),
      ...([
        [7.68, 3.95],
        [7.42, 3.5],
        [7.12, 3.12],
        [7.08, 2.94],
        [6.5, 2.97],
      ] as const),
      ...([
        [6.32, 3.35],
        [6.38, 4.0],
      ] as const),
    ],
    { out: 0.48, round: 0.3 },
  )
  // The cloth behind him makes a loop.
  wall.limb([
    ...([
      [6.4, 5.5, 0.12, 0.13],
      [6.33, 4.7, 0.12, 0.12],
      [6.16, 4.15, 0.12, 0.1],
    ] as const),
    ...([
      [6.03, 3.7, 0.12, 0.08],
      [6.12, 3.38, 0.14, 0.08],
      [6.3, 3.2, 0.2, 0.1],
    ] as const),
  ])
  wall.limb([
    ...([
      [6.38, 3.3, 0.3, 0.2],
      [6.32, 2.9, 0.28, 0.15],
      [6.25, 2.5, 0.26, 0.11],
    ] as const),
    [6.22, 2.33, 0.26, 0.11],
  ])
  wall.limb([
    [6.15, 2.3, 0.26, 0.11],
    [6.42, 2.28, 0.3, 0.09],
    [6.68, 2.24, 0.3, 0.05],
  ])
  // His front knee is bent, and the foot stands on the spade.
  wall.limb([
    ...([
      [7.3, 4.25, 0.4, 0.24],
      [7.85, 4.0, 0.46, 0.2],
      [7.95, 3.5, 0.4, 0.14],
    ] as const),
    ...([
      [7.97, 3.0, 0.34, 0.1],
      [8.0, 2.82, 0.34, 0.09],
    ] as const),
  ])
  wall.limb([
    [8.0, 2.78, 0.34, 0.09],
    [8.35, 2.76, 0.36, 0.08],
    [8.62, 2.7, 0.34, 0.05],
  ])
  wall.limb([
    ...([
      [6.78, 5.95, 0.34, 0.23],
      [7.1, 5.62, 0.54, 0.19],
      [7.55, 5.52, 0.56, 0.15],
    ] as const),
    [8.05, 5.55, 0.54, 0.1],
  ])
  wall.put(handOf('fist'), {
    ...{ at: [8.02, 5.55, 0.56], size: 2.5, turn: turnBy(0, 0, -90), mirrored: true },
  })
  wall.limb(
    [
      [8.28, 6.9, 0.46, 0.045],
      [8.29, 4.8, 0.48, 0.045],
      [8.27, 2.7, 0.42, 0.045],
    ],
    0.01,
  )
  wall.plate(
    [
      [8.1, 2.72],
      [8.48, 2.72],
      [8.46, 2.4],
      [8.28, 2.18],
      [8.12, 2.4],
    ],
    {
      ...{ out: 0.36, round: 0.1 },
    },
  )
  crumple(wall.clay, {
    region: (x, y) =>
      Math.min(
        Math.max(6.2 - x, x - 7.35, 2.9 - y, y - 6.1),
        Math.max(7.0 - x, x - 8.3, 2.2 - y, y - 3.6),
        Math.max(7.3 - x, x - 8.24, 4.3 - y, y - 4.9),
      ),
    ...({ way: [0.12, 1, 0], every: 0.12, long: 0.9, deep: 0.022 } as const),
  })
}
