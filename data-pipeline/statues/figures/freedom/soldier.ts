import type { Box, Clay } from '../../clay.ts'
import { Wall } from '../../wall.ts'
import { addPerson, turnBy } from './people.ts'

/** The soldier who breaks the bars of the prison below the sun, and two prisoners. The middle of the whole story. */
export function soldierGroup(cell: number, box?: Box): Clay {
  const wall = new Wall(cell, [20.1, 1.9], [29.9, 9.8], box)
  // The sun.
  wall.plate(
    Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2
      return [23.84 + Math.cos(angle) * 0.54, 9.14 + Math.sin(angle) * 0.54] as const
    }),
    { out: 0.22, round: 0.05 },
  )
  addSoldier(wall)
  addPrisoners(wall)
  return wall.clay
}

function addSoldier(wall: Wall): void {
  // The broken wall that he steps over.
  wall.plate(
    [
      ...([
        [20.98, 5.55],
        [21.24, 5.55],
        [21.27, 5.18],
        [21.54, 5.14],
        [21.66, 5.3],
      ] as const),
      ...([
        [21.72, 4.6],
        [22.1, 4.3],
        [22.1, 3.4],
        [22.3, 3.1],
        [21.56, 2.55],
      ] as const),
      ...([
        [21.16, 3.1],
        [20.98, 3.8],
      ] as const),
    ],
    { out: 0.2, round: 0.05, sharp: true },
  )
  addPerson(
    wall,
    {
      size: 3.35,
      hip: [23.46, 5.12, 0.24],
      lean: 9,
      long: [1.02, 0.96, 0.86],
      arms: {
        R: { wrist: [20.8, 6.97, 0.26], elbow: [0, -1, -0.2], hand: 'fist', palm: [0, 0, -1] },
        L: { wrist: [25.5, 6.95, 0.26], elbow: [0, -1, -0.2], hand: 'fist', palm: [0, 0, -1] },
      },
      legs: {
        R: { ankle: [21.95, 3.6, 0.22], knee: [-1, 0.9, 0.35], toes: [-0.8, 0, 0.6] },
        L: { ankle: [25.95, 3.98, 0.14], knee: [0.2, 1, 0.3], toes: [0.8, -0.3, 0.5] },
      },
    },
    { kind: 'helmet', at: [23.07, 7.27, 0.38], size: 3, turn: turnBy(-58, 4, 2) },
  )
}

function addPrisoners(wall: Wall): void {
  // The post of the gate between them and the soldier.
  wall.plate(
    [
      [25.7, 8.7],
      [25.84, 8.7],
      [25.95, 8.5],
      [25.97, 5.25],
      [25.7, 5.25],
    ],
    {
      ...{ out: 0.26, round: 0.06, sharp: true },
    },
  )
  wall.plate(
    [
      [28.15, 6.85],
      [28.7, 6.55],
      [28.4, 5.95],
      [28.0, 5.9],
    ],
    {
      ...{ out: 0.14, round: 0.03, sharp: true },
    },
  )
  wall.plate(
    [
      [26.45, 3.75],
      [27.08, 3.75],
      [27.02, 2.85],
      [26.45, 2.85],
    ],
    {
      ...{ out: 0.14, round: 0.03, sharp: true },
    },
  )
  // The one behind lifts both hands and throws back his head.
  addPerson(
    wall,
    {
      size: 3.1,
      hip: [27.5, 4.75, 0.06],
      lean: -2,
      long: [1.2, 1.12, 1],
      arms: {
        R: { wrist: [26.98, 8.8, 0.22], elbow: [-1, -0.2, -0.2], hand: 'open', way: [0, 1, 0.05] },
        L: { wrist: [28.72, 8.5, 0.22], elbow: [1, -0.3, -0.2], hand: 'fist', palm: [0, 0, 1] },
      },
      above: 0.9,
    },
    { kind: 'bald', at: [27.74, 7.05, 0.36], size: 2.3, turn: turnBy(6, -26, 0) },
  )
  wall.limb([
    ...([
      [27.95, 4.7, 0.1, 0.3],
      [28.3, 3.95, 0.12, 0.22],
    ] as const),
    [28.56, 3.35, 0.1, 0.13],
  ])

  // The one in front shows his back. His hair flies like water.
  addPerson(wall, {
    size: 3.1,
    hip: [27.52, 4.2, 0.4],
    yaw: 180,
    lean: 1,
    long: [0.96, 0.95, 0.92],
    arms: {
      L: { wrist: [26.2, 6.6, 0.44], elbow: [-1, -0.7, 0.1], hand: 'fist', palm: [0, 0, -1] },
      R: { wrist: [28.85, 5.6, 0.28], elbow: [0, 0, -1], hand: 'fist', palm: [0, 0, -1] },
    },
    legs: {
      L: { ankle: [26.25, 2.42, 0.34], knee: [-1, 0.9, 0.3], toes: [-1, 0, 0.1] },
      R: { ankle: [29.42, 2.5, 0.28], knee: [0.3, 1, 0.1], toes: [0.35, -1, 0.1] },
    },
  })
  addCurls(wall)
}

/** The thrown back head of the second prisoner: one large round curl with waves that run towards it. */
function addCurls(wall: Wall): void {
  wall.plate(
    [
      ...([
        [27.95, 5.92],
        [28.5, 6.05],
        [28.95, 6.08],
        [29.3, 5.85],
        [29.27, 5.4],
      ] as const),
      ...([
        [29.0, 5.02],
        [28.45, 4.98],
        [28.0, 5.08],
      ] as const),
    ],
    { out: 0.28, round: 0.16 },
  )
  wall.egg([28.92, 5.6, 0.26], [0.33, 0.36, 0.28], 0.1)
  const waves = [
    [
      [28.0, 5.78, 0.34],
      [28.45, 5.98, 0.36],
      [28.9, 5.98, 0.38],
      [29.2, 5.72, 0.34],
    ],
    [
      [28.05, 5.55, 0.32],
      [28.5, 5.62, 0.36],
      [28.85, 5.75, 0.44],
      [29.0, 5.55, 0.46],
    ],
    [
      [28.05, 5.3, 0.3],
      [28.5, 5.28, 0.34],
      [28.95, 5.25, 0.38],
      [29.22, 5.5, 0.34],
    ],
    [
      [28.1, 5.1, 0.28],
      [28.5, 5.06, 0.3],
      [28.98, 5.04, 0.26],
    ],
  ] as const
  for (const wave of waves)
    wall.limb(
      wave.map(([x, y, z], i) => [x, y, z - 0.06, 0.12 - i * 0.01] as const),
      0.05,
    )
  // A snail of hair.
  wall.line(
    Array.from({ length: 22 }, (_, i) => {
      const [angle, far] = [2.6 - i * 0.5, 0.33 - i * 0.0135]
      return [28.92 + Math.cos(angle) * far, 5.6 + Math.sin(angle) * far] as const
    }),
    ...([0.045, -0.05] as const),
  )
}
