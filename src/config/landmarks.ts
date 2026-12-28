/** When the famous places appear and when the game says their name. Metres. */
export const LANDMARKS = {
  /** Places this close to the camera belong to the first picture. */
  first: 650,
  /** Further away than needed before one is removed. Without this, it would load and unload in turns. */
  keepExtra: 600,
  /** Half of the largest model, from its middle. */
  widest: 260,
  /** Fine sculptures are made this many times further away than they are shown. */
  prepare: 1.7,
  /** From the edge of a place to you: close enough to see its card. The streets around ساحة التحرير need this much. */
  greet: 62,
} as const
