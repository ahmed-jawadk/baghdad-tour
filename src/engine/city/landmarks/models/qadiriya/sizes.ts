/**
 * Heights in metres. Three photos were compared with the map: one from the street of the 1920s, one of the 1960s and
 * one from the courtyard of 2016. The known places of the domes and towers give the place of each camera, and all
 * three photos agree to about 1 m.
 */
import type { Minaret } from '../../kit/minaret.ts'
import { EDGE, IRON } from '../../kit/old-brick.ts'
import { brick, carved, smooth, stone, tiles } from '../../kit/stuff.ts'

export const UP = {
  /** The walls around the courtyard, the walls along the streets, and the gate. */
  ...{ court: 9.2, street: 9.8, gate: 11.6 },
  /** The buildings of pale stone: around the courtyard, and the one beside شارع الكفاح. */
  ...{ stone: 10.4, front: 11.6 },
} as const

export const GREAT_DOME = { block: 11, foot: 11.2, tip: 19.9 } as const
export const BLUE_DOME = { band: 11.2, foot: 11.9, tip: 17.7 } as const

export const YELLOW_BRICK = brick('#d3b781', 0.3)
export const CORNICE = smooth('#e4ddcd')
export const MARBLE = stone('#dcd9d0')
export const PALE_STONE = stone('#cdbf9f', 0.4)
export const STONE_EDGE = smooth('#d8ccb0')
/** The same bricks and stones, cut into stars. */
export const BRICK_STARS = carved('#dcc592', 0.55)
export const STONE_STARS = carved('#d6c8a8', 0.55)
export const FLAT_ROOF = smooth('#c9bfa9')
export const BLUE_IRON = smooth('#2c4a78')
/** White vines on dark blue stand in for the verses. We copy no writing. */
export const VERSES = tiles('curls', '#27387f', 0.62)
export const TURQUOISE_LINE = tiles('plain', '#3aa0a2', 1)

/** World metres. The only minaret that is not on the map. Worked out from two photos, right to about 4 m. */
export const STRIPED_PLACE = { x: -98.3, y: 1027.8 } as const

/** Yellow brick with small dark blue lozenges and a smooth tiled cap, on a thick foot with eight sides. */
export const BRICK_MINARET: Minaret = {
  ...{ foot: 8.5, galleries: [{ comb: 13.5, floor: 15.6, rail: 17.2, radius: 2.5 }] },
  ...{ radii: [1.75, 1.18], neck: 20.5, cap: 21, tip: 22.5, band: 0.55 },
  stuff: {
    ...{ shaft: tiles('studs', '#2b3566', 0.62), band: TURQUOISE_LINE, comb: EDGE },
    ...{ shade: tiles('plain', '#4f8f9c', 0.5), rail: tiles('border', '#4b8fa0', 0.9) },
    ...{ collar: TURQUOISE_LINE, cap: tiles('garden', '#4a93b5', 0.6), finial: IRON },
  },
  ...{ rows: 4, ribs: 0, finial: 1.5 },
}

/** Slanting lines of blue stones, and a turquoise cap with ribs. */
export const STRIPED_MINARET: Minaret = {
  ...{ foot: 8.5, galleries: [{ comb: 14.7, floor: 16.3, rail: 17.3, radius: 2 }] },
  ...{ radii: [1.32, 1.06], neck: 21.3, cap: 22.5, tip: 24.3, band: 0.7 },
  stuff: {
    ...{ shaft: tiles('slanted', '#35518f', 0.8), band: VERSES },
    ...{ comb: tiles('plain', '#5fa6a8', 0.5), shade: VERSES },
    ...{ rail: tiles('border', '#3f8f98', 0.7), collar: tiles('flowers', '#3d8f96', 0.6) },
    ...{ cap: tiles('plain', '#2f9287', 1), finial: IRON },
  },
  ...{ rows: 4, ribs: 20 },
}
