/**
 * Graves lie across the direction of prayer, 200 degrees from north in Baghdad. This is the direction of their long
 * side, in radians anticlockwise from east.
 */
export const GRAVES_LIE = ((90 - 110) * Math.PI) / 180

/** A crowded cemetery, as photos from the air show مقبرة الشيخ معروف. Metres. The places of the graves are ours. */
export const CEMETERY = {
  /**
   * From the middle of one grave to the next, along and across. The gaps between them are too narrow for a motorcycle,
   * because nobody rides between graves.
   */
  along: 2.72,
  across: 1.72,
  /** The share of places with a grave. */
  full: 0.87,
  /** How far a grave may lie beside its place, and how far a whole row swings to and fro over `bend` metres. */
  slip: 0.16,
  swing: 0.9,
  bend: 34,
  grave: { long: [1.85, 2.15], wide: [0.92, 1.1], high: [0.42, 0.95] },
  lid: { over: 0.05, high: 0.1 },
  /** The share of graves with an upright stone at one end, and its size. */
  stones: 0.55,
  stone: { thick: 0.13, wide: 0.56, high: [0.45, 0.85] },
  /** Metres from the middle of a grave to the edge of a street, a wall and a trunk. */
  free: { road: 1.9, wall: 1.7, trunk: 1.5 },
  /** Brick and plaster, pale from sun and dust. */
  colours: ['#cdbb9c', '#d8c9ae', '#c2ad8b', '#ddd2bd', '#c9b292', '#d2bfa2', '#b9a382'],
  lids: ['#dccfb8', '#d2c4aa', '#e3d9c6', '#c9baa0'],
} as const
