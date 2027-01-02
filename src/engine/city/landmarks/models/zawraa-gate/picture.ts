import type { Facade } from '../../kit/facade.ts'
import { rectangle } from '../../kit/outlines.ts'
import { smooth, tiles } from '../../kit/stuff.ts'

/**
 * The pictures of glazed tiles beside the gate. Nobody could tell us who made the real ones, so these are our own, with
 * the same colours and a few things that belong to Baghdad: the sun above the river, domes, a palm and a ship.
 * Every shape is measured in shares of the picture, from its lower left corner.
 */
type Shape = readonly [hex: string, ...points: number[]]

interface Picture {
  /** Fields of colour behind everything: left, foot, right and top. */
  readonly fields: readonly (readonly [string, number, number, number, number])[]
  /** Shapes on top of them, in the order in which they are laid. */
  readonly shapes: readonly Shape[]
  readonly suns: readonly (readonly [hex: string, x: number, y: number, radius: number])[]
}

const RIVER: Picture = {
  fields: [
    ['#d4912f', 0, 0, 0.09, 1],
    ['#4d5796', 0.09, 0.45, 0.2, 1],
    ['#7b2423', 0.09, 0, 0.2, 0.45],
    ['#6ba24a', 0.2, 0.3, 0.36, 1],
    ['#1f2f7c', 0.2, 0, 0.5, 0.3],
    ['#a8606c', 0.36, 0.55, 0.52, 1],
    ['#2c7c86', 0.36, 0.3, 0.52, 0.55],
    ['#c9b236', 0.52, 0.55, 0.64, 1],
    ['#37a3ad', 0.5, 0, 0.64, 0.55],
    ['#8a2b28', 0.64, 0, 0.74, 0.6],
    ['#5b79b5', 0.64, 0.6, 0.8, 1],
    ['#d9a53c', 0.74, 0, 0.9, 0.6],
    ['#284a8f', 0.8, 0.6, 0.9, 1],
    ['#d4912f', 0.9, 0, 1, 1],
  ],
  shapes: [
    // The river runs through all fields.
    [
      '#3e8fc0',
      0.09,
      0.12,
      0.3,
      0.2,
      0.5,
      0.13,
      0.7,
      0.2,
      0.9,
      0.12,
      0.9,
      0.24,
      0.7,
      0.33,
      0.5,
      0.26,
      0.3,
      0.33,
      0.09,
      0.25,
    ],
    [
      '#e9dfc2',
      0.09,
      0.2,
      0.3,
      0.28,
      0.5,
      0.21,
      0.7,
      0.28,
      0.9,
      0.2,
      0.9,
      0.215,
      0.7,
      0.295,
      0.5,
      0.225,
      0.3,
      0.295,
      0.09,
      0.215,
    ],
    // A mosque with two minarets.
    ['#efe0bb', 0.38, 0.55, 0.5, 0.55, 0.5, 0.63, 0.38, 0.63],
    [
      '#2f9c98',
      0.405,
      0.63,
      0.475,
      0.63,
      0.48,
      0.7,
      0.465,
      0.77,
      0.44,
      0.83,
      0.415,
      0.77,
      0.4,
      0.7,
    ],
    ['#efe0bb', 0.365, 0.55, 0.377, 0.55, 0.375, 0.86, 0.371, 0.93, 0.367, 0.86],
    ['#efe0bb', 0.503, 0.55, 0.515, 0.55, 0.513, 0.86, 0.509, 0.93, 0.505, 0.86],
    // A palm.
    ['#5a3421', 0.272, 0.33, 0.286, 0.33, 0.283, 0.72, 0.277, 0.72],
    [
      '#1f5a35',
      0.28,
      0.72,
      0.215,
      0.66,
      0.235,
      0.78,
      0.21,
      0.82,
      0.25,
      0.85,
      0.26,
      0.94,
      0.28,
      0.88,
      0.3,
      0.94,
      0.31,
      0.85,
      0.35,
      0.82,
      0.325,
      0.78,
      0.345,
      0.66,
    ],
    // Arches of an old khan.
    ['#e6c98d', 0.76, 0.33, 0.805, 0.33, 0.805, 0.47, 0.782, 0.55, 0.76, 0.47],
    ['#e6c98d', 0.825, 0.33, 0.87, 0.33, 0.87, 0.47, 0.847, 0.55, 0.825, 0.47],
    ['#7b2423', 0.77, 0.33, 0.795, 0.33, 0.795, 0.45, 0.782, 0.5, 0.77, 0.45],
    ['#7b2423', 0.835, 0.33, 0.86, 0.33, 0.86, 0.45, 0.847, 0.5, 0.835, 0.45],
    // Rays of light over the blue.
    ['#e3b23c', 0.64, 0.66, 0.9, 0.9, 0.9, 0.95],
    ['#9db9dd', 0.64, 0.72, 0.84, 1, 0.78, 1],
  ],
  suns: [
    ['#e9bd35', 0.59, 0.8, 0.1],
    ['#f2d98a', 0.14, 0.78, 0.07],
  ],
}

const SHIP: Picture = {
  fields: [
    ['#d4912f', 0, 0, 0.1, 1],
    ['#2d6b73', 0.1, 0.6, 0.3, 1],
    ['#7b2423', 0.1, 0, 0.27, 0.6],
    ['#c79ba3', 0.27, 0, 0.46, 0.75],
    ['#b56b72', 0.3, 0.75, 0.38, 1],
    ['#26327f', 0.38, 0.75, 0.46, 1],
    ['#7d9c42', 0.46, 0.3, 0.6, 1],
    ['#8a2b28', 0.46, 0, 0.6, 0.3],
    ['#4d9fc2', 0.6, 0.55, 0.72, 1],
    ['#547a3c', 0.6, 0, 0.72, 0.55],
    ['#e2cfae', 0.72, 0, 0.79, 1],
    ['#7b2423', 0.79, 0, 0.9, 0.65],
    ['#3f9a8f', 0.79, 0.65, 0.9, 1],
    ['#d4912f', 0.9, 0, 1, 1],
  ],
  shapes: [
    // Waves, hull, masts and sails.
    ['#2f86a6', 0.27, 0, 0.46, 0, 0.46, 0.16, 0.41, 0.2, 0.365, 0.15, 0.32, 0.2, 0.27, 0.16],
    ['#6b1f1d', 0.29, 0.38, 0.32, 0.34, 0.42, 0.34, 0.455, 0.43, 0.425, 0.17, 0.315, 0.17],
    ['#efe3c4', 0.31, 0.255, 0.43, 0.255, 0.431, 0.285, 0.307, 0.285],
    ['#4b2a1c', 0.362, 0.34, 0.369, 0.34, 0.369, 0.92, 0.362, 0.92],
    ['#f0e2bd', 0.325, 0.42, 0.36, 0.4, 0.36, 0.66, 0.33, 0.62, 0.34, 0.52],
    ['#f0e2bd', 0.372, 0.4, 0.425, 0.42, 0.408, 0.52, 0.42, 0.63, 0.372, 0.68],
    ['#e3b23c', 0.372, 0.7, 0.41, 0.69, 0.4, 0.78, 0.372, 0.86],
    // A blue arch with a door of light.
    ['#4d9fc2', 0.13, 0.08, 0.24, 0.08, 0.24, 0.4, 0.22, 0.5, 0.185, 0.57, 0.15, 0.5, 0.13, 0.4],
    [
      '#efe3c4',
      0.15,
      0.08,
      0.22,
      0.08,
      0.22,
      0.38,
      0.205,
      0.45,
      0.185,
      0.5,
      0.165,
      0.45,
      0.15,
      0.38,
    ],
    // Hills, and the walls of a round city.
    ['#c9b236', 0.46, 0.3, 0.6, 0.3, 0.6, 0.42, 0.55, 0.5, 0.5, 0.44, 0.46, 0.47],
    [
      '#e2b877',
      0.475,
      0.06,
      0.585,
      0.06,
      0.585,
      0.2,
      0.565,
      0.2,
      0.565,
      0.24,
      0.545,
      0.24,
      0.545,
      0.2,
      0.515,
      0.2,
      0.515,
      0.24,
      0.495,
      0.24,
      0.495,
      0.2,
      0.475,
      0.2,
    ],
    // A tea pot, and a pomegranate tree.
    [
      '#d9a53c',
      0.815,
      0.12,
      0.875,
      0.12,
      0.885,
      0.24,
      0.865,
      0.34,
      0.85,
      0.36,
      0.85,
      0.41,
      0.84,
      0.41,
      0.84,
      0.36,
      0.825,
      0.34,
      0.805,
      0.24,
    ],
    [
      '#1f5a35',
      0.62,
      0.3,
      0.64,
      0.26,
      0.68,
      0.26,
      0.7,
      0.3,
      0.705,
      0.42,
      0.68,
      0.5,
      0.64,
      0.5,
      0.615,
      0.42,
    ],
    ['#5a3421', 0.655, 0.05, 0.665, 0.05, 0.665, 0.27, 0.655, 0.27],
    // A dark line swings across everything.
    ['#3a1d2a', 0.1, 0.66, 0.2, 0.7, 0.3, 0.68, 0.3, 0.71, 0.2, 0.73, 0.1, 0.69],
    ['#26327f', 0.79, 0.72, 0.9, 0.68, 0.9, 0.73, 0.79, 0.77],
  ],
  suns: [
    ['#eef0e2', 0.66, 0.82, 0.09],
    ['#b33a2a', 0.64, 0.38, 0.035],
    ['#b33a2a', 0.68, 0.42, 0.035],
    ['#b33a2a', 0.665, 0.33, 0.035],
  ],
}
export const PICTURES = [RIVER, SHIP] as const

/** The dark joint around every field. */
const JOINT = 0.03
const GROUND = smooth('#2e1c1a')

/** Lays a picture into a recess of a wall: `frame` is its left, foot, right and top, `back` how deep it lies. */
export function addPicture(
  wall: Facade,
  fine: Facade,
  { fields, shapes, suns }: Picture,
  [left, foot, right, top]: readonly [number, number, number, number],
  back: number,
): void {
  const [wide, high] = [right - left, top - foot]
  wall.sheet([rectangle(left, foot, right, top)], GROUND, back)
  for (const [hex, a, b, c, d] of fields)
    wall.sheet(
      [
        rectangle(
          ...([left + a * wide + JOINT, foot + b * high + JOINT] as const),
          ...([left + c * wide - JOINT, foot + d * high - JOINT] as const),
        ),
      ],
      tiles('plain', hex, 0.3),
      back + 0.02,
    )
  shapes.forEach(([hex, ...points], i) => {
    const outline = points.map((n, k) => (k % 2 ? foot + n * high : left + n * wide))
    fine.sheet([outline], tiles('plain', hex, 0.3), back + 0.04 + i * 0.004)
  })
  for (const [hex, x, y, radius] of suns)
    fine.disc(
      left + x * wide,
      foot + y * high,
      radius * high,
      back,
      back + 0.12,
      tiles('plain', hex, 0.3),
    )
}
