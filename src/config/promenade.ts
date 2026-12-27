/**
 * A street for people, paved from house to house, with a tram in the middle: شارع الرشيد since 2026.
 * Sizes in metres, read from photos of 2025 and 2026. See docs/research/rashid-street.md.
 */
export const PROMENADE = {
  /** From kerb to kerb. */
  width: 10.2,
  /** Smooth stones along both kerbs, for bicycles. The rest is paved with small setts. */
  strip: 1.65,
  /** The least that stays free between a kerb and the columns. */
  pavement: 1.35,
  /** How far the slabs reach from the kerb: below the houses on columns up to their shops, and into every gap. */
  reach: 8,
  /** Rails lie 1,435 mm apart. */
  gauge: 1.435,
} as const
