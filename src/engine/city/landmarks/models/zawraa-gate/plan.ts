import { brick, smooth, stone } from '../../kit/stuff.ts'

/**
 * The main gate of متنزه الزوراء. Widths come from the map. Heights were measured in the photo of the main gate, where
 * the towers, 5.35 m wide, give the scale. Metres from the middle, seen from شارع دمشق.
 */
export const GATE = { half: 10.7, deep: 3.55 } as const
/** Where a tower begins, and the heights of its parts. */
export const TOWER = { from: 5.35, niche: 10.8, frieze: 12.9, cornice: 14.3, top: 15.3 } as const
export const BEAM = { foot: 10.7, edge: 12.2, top: 14.9, deep: 3.1, below: 1.5 } as const
/** The arch stands alone between the towers, and nothing touches it. */
export const ARCH = {
  ...{ outer: 8.4, outerTop: 9.05, inner: 5.75, innerTop: 8, spring: 4.5 },
  /** Half of its depth. */
  deep: 2,
} as const
/** The walls with the pictures: they begin at a tower and end where the fence of the park begins. */
export const WALL = { high: 4.3, cornice: 0.5, thick: 0.9 } as const
export const WALLS = [
  { from: [-19.7, 9.9], to: [-10.7, 1.5] },
  { from: [10.7, 1.5], to: [20.4, 8.3] },
] as const

export const BRICK = brick('#c69c62', 0.35)
export const EDGE = brick('#d3ae76', 0.6)
export const STONE = stone('#e0cfae', 0.35)
export const SMOOTH = smooth('#d9c7a3')
