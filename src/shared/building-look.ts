import { seededRandom, seedFromPosition } from './random.ts'
import type { BuildingKind, BuildingStyle, Coordinates } from './tile.ts'

/** Roof colours start from a photo taken above Tahrir Square. See CREDITS.md. */
const EVERYDAY_ROOFS = [
  '#d8c7b5',
  '#c8b8a4',
  '#d3bfa9',
  '#c8c0b4',
  '#e3d8ca',
  '#b9a994',
  '#e0ceb7',
  '#ad9e8d',
  '#c3b0a0',
] as const
const INDUSTRIAL_ROOFS = ['#a69685', '#9e8e7d', '#b4aca2', '#c9c4bc'] as const
const WORSHIP_ROOFS = ['#e6dcc8', '#dccfb8'] as const

/** All roof colours in one list, so a file can store a colour as a small number. */
export const ROOF_COLOURS: readonly string[] = [
  ...EVERYDAY_ROOFS,
  ...INDUSTRIAL_ROOFS,
  ...WORSHIP_ROOFS,
]
/** Plaster, pale concrete, grey concrete, yellow brick, limestone, cream paint and pale brick. */
export const WALL_COLOURS: readonly string[] = [
  '#d6bd94',
  '#e0d0b4',
  '#c9b8a2',
  '#ccab79',
  '#dccfb6',
  '#e6d7b8',
  '#d8c396',
]
export const BRICK_WALL = 3
export const STONE_WALL = 4
export const PALE_BRICK_WALL = 6

/** Positions in WALL_COLOURS. A wall that is listed more often is used more often. */
const WALLS: Readonly<Record<BuildingStyle, readonly number[]>> = {
  modern: [0, 1, 2, 3, 5],
  old: [3, 3, 3, 3, 0, 5],
  arcade: [6, 6, 6, 3, 5, 1],
  villa: [4, 4, 5, 3, 1, 0],
}

export interface BuildingLook {
  /** Positions in ROOF_COLOURS and WALL_COLOURS. */
  readonly roof: number
  readonly wall: number
  /** Continues the same row of random numbers, for everything else on this building. */
  readonly random: () => number
}

const roofRange = (kind: BuildingKind): readonly [first: number, count: number] => {
  if (kind === 'industrial') return [EVERYDAY_ROOFS.length, INDUSTRIAL_ROOFS.length]
  if (kind === 'worship')
    return [EVERYDAY_ROOFS.length + INDUSTRIAL_ROOFS.length, WORSHIP_ROOFS.length]
  return [0, EVERYDAY_ROOFS.length]
}

/** The flat map, the 3D city and the far city all ask here, so one building has the same colours everywhere. */
export function buildingLook(
  kind: BuildingKind,
  style: BuildingStyle,
  outline: Coordinates,
): BuildingLook {
  const random = seededRandom(seedFromPosition(outline[0] ?? 0, outline[1] ?? 0))
  const [first, count] = roofRange(kind)
  const roof = first + Math.floor(random() * count)
  const walls = WALLS[style]
  return { roof, wall: walls[Math.floor(random() * walls.length)] ?? 0, random }
}
