import type { Box, Clay } from '../../clay.ts'
import { crumple } from '../../cloth.ts'
import { Wall, type Spot } from '../../wall.ts'
import { addHead, addPerson, handOf, turnBy } from './people.ts'

/** The two rivers as women with wheat and dates, a girl between them, then peace, and freedom with her torch. */
export function riversGroup(cell: number, box?: Box): Clay {
  const wall = new Wall(cell, [8.85, 1.6], [20.1, 8.4], box)
  addWheat(wall)
  addDates(wall)
  addGirl(wall)
  addPeace(wall)
  addFreedom(wall)
  return wall.clay
}

/** Long folds that hang down, for the robe inside an outline of four numbers. */
function hang(
  wall: Wall,
  [left, right, low, high]: readonly [number, number, number, number],
  deep = 0.022,
  every = 0.12,
): void {
  crumple(wall.clay, {
    region: (x, y) => Math.max(left - x, x - right, low - y, y - high),
    ...({ way: [0.04, 1, 0], every, long: 1.1, deep } as const),
  })
}

function addWheat(wall: Wall): void {
  const sheaf: Spot[] = [
    ...([
      [8.98, 6.3],
      [9.2, 6.82],
      [9.65, 6.82],
      [10.2, 6.68],
      [10.52, 6.38],
    ] as const),
    ...([
      [10.8, 6.0],
      [10.5, 5.62],
      [10.1, 5.5],
      [9.8, 5.7],
      [9.3, 5.74],
      [9.02, 5.92],
    ] as const),
  ]
  wall.plate(sheaf, { out: 0.24, round: 0.12 })
  const robe: Spot[] = [
    ...([
      [9.38, 5.72],
      [9.5, 5.35],
      [9.55, 4.9],
      [9.43, 4.2],
      [9.44, 3.5],
    ] as const),
    ...([
      [9.28, 2.75],
      [9.18, 2.32],
      [9.55, 2.12],
      [10.0, 2.12],
      [10.3, 2.5],
    ] as const),
    ...([
      [10.36, 3.4],
      [10.38, 4.4],
      [10.32, 5.0],
      [10.2, 5.4],
      [10.12, 5.72],
      [9.75, 5.9],
    ] as const),
  ]
  wall.plate(robe, { out: 0.34, round: 0.28 })
  wall.egg([9.95, 4.85, 0.24], [0.34, 0.46, 0.22], 0.15)
  hang(wall, [9.2, 10.5, 2.1, 5.5])
  addHead(
    wall,
    { kind: 'woman', at: [9.76, 6.27, 0.36], size: 2.2, turn: turnBy(8) },
    [9.76, 5.8, 0.24],
  )
  // Both arms hold the sheaf on her head.
  wall.limb([
    ...([
      [9.5, 5.58, 0.22, 0.15],
      [9.65, 5.84, 0.44, 0.13],
      [10.0, 5.9, 0.46, 0.11],
    ] as const),
    ...([
      [10.18, 6.12, 0.42, 0.1],
      [10.2, 6.5, 0.34, 0.09],
    ] as const),
  ])
  wall.limb([
    ...([
      [10.06, 5.5, 0.22, 0.16],
      [10.4, 5.66, 0.38, 0.14],
      [10.52, 5.92, 0.38, 0.12],
    ] as const),
    ...([
      [10.4, 6.3, 0.34, 0.1],
      [10.28, 6.56, 0.3, 0.08],
    ] as const),
  ])
  // Her hem is open above one foot.
  wall.line(
    [
      [9.45, 2.45],
      [9.55, 2.72],
      [9.9, 2.72],
    ],
    0.07,
    -0.06,
  )
  wall.limb([
    [9.55, 2.35, 0.3, 0.1],
    [9.3, 2.28, 0.32, 0.08],
    [9.16, 2.24, 0.3, 0.05],
  ])
}

function addDates(wall: Wall): void {
  wall.plate(
    [
      [10.15, 2.1],
      [10.15, 4.75],
      [10.6, 5.2],
      [11.4, 5.2],
      [11.9, 4.6],
      [11.9, 2.1],
    ],
    {
      ...{ out: 0.14, round: 0.04, sharp: true },
    },
  )
  const robe: Spot[] = [
    ...([
      [11.22, 5.9],
      [11.3, 6.1],
      [11.6, 6.15],
      [12.0, 6.1],
      [12.1, 5.7],
    ] as const),
    ...([
      [12.02, 4.6],
      [11.94, 3.4],
      [11.86, 2.3],
      [11.35, 2.3],
      [11.3, 3.6],
      [11.2, 5.0],
    ] as const),
  ]
  wall.plate(robe, { out: 0.32, round: 0.24 })
  hang(wall, [11.1, 12.2, 2.42, 5.9])
  // The crown of a palm: thick leaves with a rib.
  const leaves: readonly (readonly [
    out: number,
    rib: readonly Spot[],
    outline: readonly Spot[],
  ])[] = [
    [
      0.16,
      [
        [11.75, 7.08],
        [12.1, 7.24],
        [12.5, 7.1],
      ],
      [
        [11.58, 7.02],
        [11.75, 7.3],
        [12.05, 7.4],
        [12.4, 7.32],
        [12.68, 7.02],
        [12.1, 7.02],
      ],
    ],
    [
      0.24,
      [
        [11.0, 6.6],
        [11.25, 6.88],
        [11.7, 6.92],
      ],
      [
        [10.9, 6.46],
        [10.98, 6.85],
        [11.35, 7.09],
        [11.78, 7.0],
        [11.75, 6.8],
        [11.25, 6.5],
      ],
    ],
    [
      0.28,
      [
        [12.25, 6.5],
        [12.5, 6.4],
        [12.55, 6.05],
      ],
      [
        [12.05, 6.62],
        [12.45, 6.64],
        [12.76, 6.42],
        [12.75, 6.08],
        [12.5, 6.0],
        [12.26, 5.82],
      ],
    ],
    [
      0.34,
      [
        [11.95, 6.84],
        [12.3, 6.88],
        [12.7, 6.76],
      ],
      [
        [11.82, 6.78],
        [12.1, 6.98],
        [12.55, 7.0],
        [12.82, 6.72],
        [12.6, 6.66],
        [12.2, 6.7],
      ],
    ],
  ]
  for (const [out, rib, outline] of leaves) {
    wall.plate(outline, { out, round: 0.1, melt: 0.01 })
    wall.line(rib, 0.05, 0.03)
  }
  addHead(
    wall,
    { kind: 'woman', at: [11.63, 6.42, 0.36], size: 1.95, turn: turnBy(14) },
    [11.63, 5.95, 0.24],
  )
  wall.limb([
    ...([
      [11.36, 5.9, 0.18, 0.14],
      [11.3, 6.45, 0.38, 0.11],
      [11.42, 6.82, 0.4, 0.1],
    ] as const),
    [11.78, 6.92, 0.36, 0.08],
  ])
  wall.limb([
    ...([
      [11.94, 5.9, 0.18, 0.14],
      [11.98, 6.45, 0.4, 0.11],
      [12.08, 6.76, 0.42, 0.1],
    ] as const),
    [12.6, 6.84, 0.4, 0.07],
  ])
  wall.plate(
    [
      [10.05, 2.4],
      [12.15, 2.4],
      [12.15, 2.1],
      [10.05, 2.1],
    ],
    {
      ...{ out: 0.42, round: 0.1, sharp: true },
    },
  )
}

function addGirl(wall: Wall): void {
  wall.plate(
    [
      [10.85, 4.62],
      [11.18, 4.62],
      [11.18, 3.95],
      [11.36, 2.92],
      [10.74, 2.92],
      [10.85, 3.95],
    ],
    {
      ...{ out: 0.4, round: 0.14, sharp: true },
    },
  )
  hang(wall, [10.6, 11.5, 2.95, 4.5], 0.014, 0.09)
  addHead(wall, { kind: 'man', at: [11.02, 4.95, 0.42], size: 1.3 }, [11.02, 4.68, 0.34])
  for (const side of [-1, 1]) {
    const x = 11.02
    wall.limb([
      ...([
        [x + side * 0.13, 4.56, 0.36, 0.08],
        [x + side * 0.36, 4.7, 0.42, 0.07],
      ] as const),
      [x + side * 0.42, 5.14, 0.42, 0.05],
    ])
    wall.limb([
      [x + side * 0.12, 2.95, 0.34, 0.075],
      [x + side * 0.12, 2.42, 0.34, 0.06],
    ])
    wall.limb([
      [x + side * 0.12, 2.43, 0.36, 0.06],
      [x + side * 0.14, 2.42, 0.48, 0.045],
    ])
  }
  // The tray on her head.
  wall.plate(
    [
      [10.52, 5.27],
      [11.62, 5.27],
      [11.62, 5.15],
      [10.52, 5.15],
    ],
    {
      ...{ out: 0.58, round: 0.03, sharp: true },
    },
  )
}

function addPeace(wall: Wall): void {
  wall.plate(
    [
      [13.9, 8.18],
      [14.76, 8.08],
      [14.82, 6.9],
      [13.95, 6.9],
    ],
    {
      ...{ out: 0.13, round: 0.03, sharp: true },
    },
  )
  const cloak: Spot[] = [
    ...([
      [13.45, 6.95],
      [13.9, 7.02],
      [14.5, 7.04],
      [14.86, 6.9],
      [14.92, 6.2],
    ] as const),
    ...([
      [14.99, 5.55],
      [14.76, 4.95],
      [14.95, 4.4],
      [15.1, 4.08],
      [14.85, 3.3],
    ] as const),
    ...([
      [14.55, 3.02],
      [14.15, 3.1],
      [13.78, 3.06],
      [13.52, 3.5],
      [13.52, 4.5],
    ] as const),
    ...([
      [13.62, 5.3],
      [13.34, 5.85],
      [13.44, 6.3],
    ] as const),
  ]
  wall.plate(cloak, { out: 0.18, round: 0.1 })
  const robe: Spot[] = [
    ...([
      [13.8, 6.85],
      [14.05, 7.02],
      [14.5, 7.02],
      [14.72, 6.85],
      [14.6, 6.3],
    ] as const),
    ...([
      [14.52, 5.8],
      [14.72, 5.1],
      [14.68, 4.2],
      [14.66, 3.4],
      [14.5, 3.08],
    ] as const),
    ...([
      [14.2, 3.16],
      [13.9, 3.1],
      [13.76, 3.5],
      [13.78, 4.6],
      [13.82, 5.2],
      [13.98, 5.8],
    ] as const),
  ]
  wall.plate(robe, { out: 0.36, round: 0.28 })
  wall.egg([14.26, 6.45, 0.26], [0.36, 0.42, 0.2], 0.15)
  // Her knees stand out, and the cloth hangs between them in short waves.
  wall.limb(
    [
      [13.98, 5.2, 0.28, 0.2],
      [13.95, 4.2, 0.34, 0.17],
      [13.92, 3.3, 0.3, 0.14],
    ],
    0.2,
  )
  wall.limb(
    [
      [14.52, 5.2, 0.28, 0.2],
      [14.53, 4.2, 0.34, 0.17],
      [14.5, 3.3, 0.3, 0.14],
    ],
    0.2,
  )
  for (let up = 5.15; up > 3.4; up -= 0.17)
    wall.line(
      [
        [14.1, up + 0.04],
        [14.24, up - 0.02],
        [14.38, up + 0.04],
      ],
      0.05,
      0.02,
    )
  addHead(
    wall,
    { kind: 'woman', at: [14.3, 7.5, 0.36], size: 2.35, turn: turnBy(-8) },
    [14.28, 7.0, 0.26],
  )
  for (const side of [-1, 1])
    wall.limb([
      ...([
        [14.3 + side * 0.2, 7.62, 0.28, 0.07],
        [14.3 + side * 0.23, 7.35, 0.32, 0.07],
      ] as const),
      [14.3 + side * 0.2, 7.08, 0.34, 0.05],
    ])
  wall.limb([
    ...([
      [13.86, 6.82, 0.22, 0.14],
      [13.74, 6.4, 0.34, 0.11],
      [13.78, 6.0, 0.4, 0.09],
    ] as const),
    ...([
      [13.45, 5.86, 0.44, 0.07],
      [13.28, 5.8, 0.46, 0.06],
    ] as const),
  ])
  wall.put(handOf('flat'), { at: [13.3, 5.81, 0.46], size: 1.7, turn: turnBy(60, 0, 105) })
  wall.limb([
    ...([
      [14.64, 6.82, 0.22, 0.14],
      [14.72, 6.4, 0.34, 0.11],
      [14.68, 6.05, 0.38, 0.08],
    ] as const),
  ])
  wall.put(handOf('flat'), { at: [14.68, 6.08, 0.38], size: 1.7, turn: turnBy(180, 0, 180) })
}

function addFreedom(wall: Wall): void {
  const skirt: Spot[] = [
    ...([
      [18.0, 4.9],
      [18.4, 5.0],
      [18.72, 4.85],
      [18.7, 4.2],
      [18.95, 3.7],
      [19.24, 3.25],
    ] as const),
    ...([
      [19.28, 2.9],
      [19.15, 2.3],
      [19.08, 1.78],
      [18.94, 1.78],
      [18.82, 2.35],
    ] as const),
    ...([
      [18.3, 2.42],
      [17.75, 2.56],
      [17.3, 2.38],
      [16.84, 2.03],
      [16.7, 2.12],
    ] as const),
    ...([
      [17.12, 2.6],
      [17.48, 3.0],
      [17.55, 3.5],
      [17.8, 4.2],
    ] as const),
  ]
  addPerson(
    wall,
    {
      size: 2.7,
      hip: [18.36, 4.35, 0.14],
      lean: -4,
      long: [1.08, 1.0, 0.8],
      shirt: true,
      arms: {
        R: { wrist: [17.5, 7.02, 0.24], elbow: [-1, -0.5, 0], hand: 'open', way: [-0.75, 0.66, 0] },
        L: { wrist: [19.58, 7.15, 0.24], elbow: [1, -0.4, 0], hand: 'fist', palm: [0, 0, 1] },
      },
      above: 0.8,
    },
    { kind: 'bald', at: [18.62, 5.86, 0.5], size: 2.2, turn: turnBy(20, -24, -6) },
  )
  wall.egg([17.28, 2.9, 0.08], [0.24, 0.22, 0.12])
  wall.plate(skirt, { out: 0.26, round: 0.22, melt: 0.14 })
  wall.limb([
    ...([
      [18.15, 4.1, 0.2, 0.24],
      [17.85, 3.3, 0.3, 0.26],
      [17.4, 2.65, 0.22, 0.16],
    ] as const),
    [16.8, 2.1, 0.12, 0.07],
  ])
  wall.limb([
    ...([
      [18.55, 4.1, 0.2, 0.24],
      [18.95, 3.25, 0.32, 0.25],
      [19.06, 2.55, 0.24, 0.15],
    ] as const),
    [19.02, 1.85, 0.14, 0.07],
  ])
  hang(wall, [17.3, 19.4, 2.3, 4.5], 0.026)
  // The torch burns in the wind.
  wall.egg([19.58, 7.7, 0.24], [0.27, 0.32, 0.2], 0.06)
  for (const [y, tip, lift] of [
    ...([
      [7.9, 19.05, 0.12],
      [7.8, 18.94, 0.1],
      [7.7, 19.0, 0.06],
    ] as const),
    ...([
      [7.6, 19.16, 0.02],
      [7.95, 19.28, 0.1],
    ] as const),
  ])
    wall.limb(
      [
        [19.5, y, 0.24, 0.1],
        [(19.5 + tip) / 2, y + lift * 0.3, 0.24, 0.06],
        [tip, y + lift, 0.2, 0.012],
      ],
      0.03,
    )
}
