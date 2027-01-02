/**
 * The station in metres from the middle of its outline on the map: to the right, and to the front, when you stand in
 * the square. Places come from the map. Heights were measured in two photos, with the 30 m between the towers and the
 * 16 m of the side entrance on the map as the scale. Both photos agree to about 5%.
 */
import { brick, polished, smooth } from '../../kit/stuff.ts'

export const BRICK = brick('#cf9d74', 0.3)
export const EDGE = brick('#d8ab82', 0.6)
export const ROOF = smooth('#b9ab94')
export const SLAB = smooth('#a67c5c')
export const PALE = smooth('#e6dfd0')
export const GREEN_GLASS = polished('#2f5a4c')
export const DARK = smooth('#2a211b')

/** The porch lies between the towers, and its glass wall is the wall on the map. */
export const PORTICO = { left: -16.7, right: 13.2, glass: 47.3, front: 54.6 } as const
/** The higher middle of the building, and the dome in it. */
export const HALL = {
  ...{ left: -25, right: 24, back: 1, front: 47.3 },
  ...{ dome: [-1.2, 18.2] as const, radius: 11 },
} as const
export const TOWERS = { rights: [-20.4, 16.9], front: 53.2, half: 3.7 } as const

export const UP = {
  ...{ wing: 10, attic: 12.9, drum: 15.2, dome: 18.6, tip: 26.5 },
  ...{ columns: 10.6, beam: 13, board: 14.6 },
  ...{ shoulder: 20.2, canopy: 21.7, clock: 24.1, crown: 26.2, tower: 32 },
} as const
