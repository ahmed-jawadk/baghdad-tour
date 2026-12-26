import { seededRandom, seedFromPosition } from './random.ts'
import type { BuildingKind, Coordinates } from './tile.ts'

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
/** Plaster, pale concrete, grey concrete and yellow brick. */
export const WALL_COLOURS: readonly string[] = ['#d6bd94', '#e0d0b4', '#c9b8a2', '#ccab79']
export const BRICK_WALL = 3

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
export function buildingLook(kind: BuildingKind, outline: Coordinates): BuildingLook {
  const random = seededRandom(seedFromPosition(outline[0] ?? 0, outline[1] ?? 0))
  const [first, count] = roofRange(kind)
  return {
    roof: first + Math.floor(random() * count),
    wall: Math.floor(random() * WALL_COLOURS.length),
    random,
  }
}
