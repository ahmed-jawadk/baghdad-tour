/** Patterns of glazed tiles. The models choose one and the shader paints it, so both read this list. */
export const TILE_PATTERNS = [
  /** Small tiles of one colour, each a little different. */
  'plain',
  /** Dark vines with yellow and white flowers, as on the domes of Baghdad. */
  'vines',
  /** A row of yellow flowers on dark blue, for the edge of a dome or an arch. */
  'border',
  /** Dense flowers on dark blue, for the panels between windows. */
  'flowers',
  /** Diamonds of glazed brick around a minaret. */
  'diamonds',
] as const
export type TilePattern = (typeof TILE_PATTERNS)[number]
