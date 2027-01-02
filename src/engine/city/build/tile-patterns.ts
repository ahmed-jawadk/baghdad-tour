/** Patterns of glazed tiles. The models choose one and the shader paints it, so both read this list. */
export const TILE_PATTERNS = [
  /** Small tiles of one colour, each a little different. */
  'plain',
  /** Dark vines with yellow and white flowers, as on the domes of Baghdad. */
  'vines',
  /** The same vines in white, as on the wings of جامع الشيخ معروف. */
  'curls',
  /** A row of yellow flowers on dark blue, for the edge of a dome or an arch. */
  'border',
  /** Dense flowers on dark blue, for the panels between windows. */
  'flowers',
  /** Vines and flowers on a ground of the chosen colour, for yellow bands and panels. */
  'garden',
  /** Diamonds of glazed brick around a minaret. */
  'diamonds',
  /** Brick with slanting lines of glazed stones that wind around a minaret, and darker bricks between them. */
  'slanted',
  /** Brick with large glazed lozenges, and smaller dark ones inside each other. */
  'lozenges',
  /** Brick with a fine net, and a small glazed stone in every mesh. */
  'studs',
  /** A thin net on a ground of the chosen colour, for domes of brick or pale tiles. */
  'net',
  /** Zigzag lines around a dome. */
  'zigzag',
] as const
export type TilePattern = (typeof TILE_PATTERNS)[number]
