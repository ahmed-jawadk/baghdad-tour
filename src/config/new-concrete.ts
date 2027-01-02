/**
 * The flyover and the underpasses of ساحة النسور, which opened in 2024 and 2025. Metres, and colours read from photos of
 * both openings. Sizes are estimates.
 */
export const NEW_CONCRETE = {
  colour: '#d6d2c9',
  kerb: {
    colours: ['#dfa321', '#2e2c2a'],
    /** Length of one painted stone. */
    stone: 1,
    /** On a bridge it stands partly on the road, because the deck leaves little room. */
    bridge: { into: 0.17, high: 0.26 },
    underpass: { into: -0.06, high: 0.45 },
  },
  /** The slab reaches over the girders, so that its edge throws a shadow on them. */
  wing: { wide: 1.3, thick: 0.45 },
  /** The beams below the slab, seen by everybody who rides under it. */
  girders: { count: 5, wide: 0.8 },
  pier: {
    every: 30,
    /** Half of its width: at the foot and below the arms. */
    foot: 1.9,
    shoulder: 2.5,
    thick: 1.5,
    /** Metres below the deck: where the arms begin and end, and the lowest point of the gap between them. */
    arms: [1.7, 0.4],
    gap: [0.9, 3],
    gapHalf: 1.35,
  },
  lamp: {
    every: 30,
    post: 0.16,
    /** One of both arms, as metres to the side and up. */
    arm: [
      [0, 6.1],
      [0.35, 7.1],
      [1.1, 7.75],
      [2.2, 7.95],
    ],
    head: 0.75,
    colour: '#54514d',
  },
  /** Painted on the walls of an open ramp, as shares of the height that the wall has above `from`. */
  waves: { from: 1, dark: '#4b4759', teal: '#7fb3b1', share: 0.4, swing: 0.16, band: 0.2 },
  /** A strip of light along the top of the walls, where they are higher than `from`. */
  light: { from: 2.4, below: 0.35, high: 0.22, colour: '#fff3d6' },
  /** The widest gap between two directions that share one deck. */
  widestGap: 7,
} as const
