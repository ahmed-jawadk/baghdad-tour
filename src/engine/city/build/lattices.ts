/** The open patterns that the shader in look/lattice.ts can draw. The model gives it the number of one. */
export const LATTICES = [
  'diamonds',
  'bars',
  /** One thin bar that runs to and fro between the two edges of a steel beam. */
  'lacing',
] as const
export type Lattice = (typeof LATTICES)[number]
