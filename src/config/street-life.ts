/** Things that stand on a street for people. Metres, and colours read from photos of Al-Rashid and Al-Mutanabbi Street. */
export const LAMPS = {
  /** Bell lamps hang from a cable between two houses. */
  every: 15,
  height: 6.7,
  /** How much the cable hangs through in its middle. */
  sag: 0.32,
  /** Houses further apart than this have no cable. */
  widest: 24,
  cable: '#2b2b2c',
  bell: '#26272a',
} as const

/** Street lamps from the map. Metres. Posts higher than `armFrom` carry their light on an arm above the street. */
export const LAMP_POSTS = {
  armFrom: 5,
  post: { width: 0.15, base: 0.34, baseHeight: 0.7 },
  arm: { length: 1.7, width: 0.09 },
  head: { length: 0.75, width: 0.3, height: 0.13 },
  lantern: { post: 0.1, width: 0.34, height: 0.42 },
  /** What a motorcycle touches. */
  thick: 0.1,
  steel: '#8c8f8e',
  glass: '#efe9d8',
} as const

/** Planters, benches and bins stand in one line behind the kerb. */
export const FURNITURE = {
  every: 5.6,
  fromKerb: 0.62,
  /** Metres that stay free beside a side street. */
  corner: 2.2,
  planter: '#e2ddd0',
  slats: '#a27a52',
  bench: '#a9a294',
} as const

export const STALLS = {
  /** Share of open shops on the promenade that put goods in front of the door. */
  goods: 0.72,
  /** Share of bookshops with a table in the street, and share of closed ones where books lie on a cloth. */
  tables: 0.8,
  cloths: 0.55,
  /** The least that stays free between two rows of tables, for people and for the motorcycle. */
  free: 2.9,
  /** Metres between two tea stands along the promenade. */
  tea: 78,
} as const

export const BOOK_COVERS = [
  '#7a2a24',
  '#234a5e',
  '#c9a24a',
  '#2f5a44',
  '#e4dcc8',
  '#1f2a44',
  '#b5542f',
  '#5d3a5c',
  '#d8cfae',
  '#3b3a38',
  '#8fa3a8',
  '#a8322c',
] as const
