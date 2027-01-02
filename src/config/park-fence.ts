/** The fence of متنزه الزوراء, read from a photo of 2014. Metres. Sizes are estimates. */
export const PARK_FENCE = {
  /** From post to post. */
  every: 3.3,
  post: { wide: 0.55, high: 2.35, colour: '#b99c74' },
  /** The crown of stone on a post, from below: how wide and how high every step is. */
  crown: [
    [0.7, 0.1],
    [0.98, 0.13],
    [0.72, 0.1],
  ],
  stone: '#d3c6ab',
  base: { thick: 0.34, high: 0.5, colour: '#b8a07c' },
  panel: { top: 2.05, thick: 0.05, colour: '#1f5a43' },
  /** What the motorcycle and our trees keep away from, beside the middle of the fence. */
  half: 0.3,
  tree: 0.9,
} as const
