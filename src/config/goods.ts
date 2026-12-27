/**
 * What a shop sells, and how that looks through its door. The sign, the goods inside and the goods in front of it all
 * follow from the trade, so nobody finds books at the butcher's.
 */

/** How goods are arranged on the shelves. The shader draws each one differently. */
export const ARRANGEMENTS = [
  'packs',
  'books',
  'hung',
  'pairs',
  'rounds',
  'jars',
  'rolls',
  'screens',
  'jewels',
  /** Not a shop with shelves but a room for guests: panels of wood, pictures and warm lamps. */
  'room',
] as const
export type Arrangement = (typeof ARRANGEMENTS)[number]

interface Goods {
  readonly look: Arrangement
  readonly colours: readonly [string, string, string, string]
  /** How strong the lamps are, from 0 to 1. */
  readonly light: number
}

export const GOODS = {
  groceries: { look: 'packs', colours: ['#b8452f', '#d9a441', '#3f7a5a', '#d8cdb4'], light: 0.5 },
  phones: { look: 'screens', colours: ['#23262b', '#5f8fc4', '#c9d4dc', '#3a3f47'], light: 0.8 },
  electric: { look: 'packs', colours: ['#d8d8d2', '#4a6d8c', '#b7b2a6', '#8c2f2a'], light: 0.7 },
  clothes: { look: 'hung', colours: ['#7a3148', '#d8cbb2', '#31506e', '#4d6a52'], light: 0.6 },
  shoes: { look: 'pairs', colours: ['#3a2a20', '#7d4e2c', '#1f1f22', '#b99a6a'], light: 0.6 },
  bread: { look: 'rounds', colours: ['#c98f4a', '#d9a864', '#b5763a', '#e2bd80'], light: 0.7 },
  sweets: { look: 'rounds', colours: ['#d99a3a', '#b5652a', '#e6c98a', '#7d9a4a'], light: 0.9 },
  drinks: { look: 'jars', colours: ['#7a2036', '#d98a2b', '#b83a2a', '#e0c05a'], light: 0.7 },
  food: { look: 'room', colours: ['#8a4a30', '#d8c8a8', '#6a3a28', '#c4633a'], light: 0.8 },
  cafe: { look: 'room', colours: ['#5e3a24', '#c9a874', '#4a2d1c', '#a8763f'], light: 1 },
  spices: { look: 'jars', colours: ['#c4571f', '#d9a21f', '#7d8a3a', '#8a2f1f'], light: 0.6 },
  dates: { look: 'rounds', colours: ['#5a3018', '#7d4a22', '#3f2212', '#a8763a'], light: 0.6 },
  fruit: { look: 'rounds', colours: ['#d9702a', '#c43a2a', '#7da03a', '#e0b83a'], light: 0.5 },
  meat: { look: 'hung', colours: ['#a8483f', '#d8d4ca', '#93382f', '#c9c4b8'], light: 0.8 },
  barber: { look: 'room', colours: ['#7f98a0', '#dcd8cc', '#8a8f90', '#b04a3a'], light: 0.9 },
  stationery: { look: 'books', colours: ['#2f5f8a', '#c4503a', '#d9b44a', '#4d7a5a'], light: 0.6 },
  fabric: { look: 'rolls', colours: ['#8a2f45', '#c9a24a', '#2f5a6a', '#d8c8b0'], light: 0.6 },
  furniture: { look: 'room', colours: ['#7a5535', '#cdbb98', '#5a3d26', '#9a7a55'], light: 0.5 },
  tools: { look: 'packs', colours: ['#4a5056', '#b5542a', '#7d8488', '#c9a03a'], light: 0.4 },
  watches: { look: 'jewels', colours: ['#2a3038', '#c9c4b4', '#b08d4a', '#3f4a55'], light: 0.9 },
  gold: { look: 'jewels', colours: ['#5a1f28', '#e0b04a', '#f0cc70', '#3a1a20'], light: 1 },
  photos: { look: 'packs', colours: ['#3a3a3c', '#b8ac94', '#6a6258', '#d8d0c0'], light: 0.6 },
  flowers: { look: 'rounds', colours: ['#c4405a', '#e0b0b8', '#6a8a45', '#e6d26a'], light: 0.5 },
  medicine: { look: 'packs', colours: ['#e0e4e0', '#4a9a7a', '#c9d4d8', '#6a9ab8'], light: 1 },
  books: { look: 'books', colours: ['#6a2f26', '#2f4a45', '#a8854a', '#3a4560'], light: 0.7 },
  copper: { look: 'rounds', colours: ['#b5683a', '#d99a4a', '#8a4a28', '#e0b870'], light: 0.8 },
} as const satisfies Record<string, Goods>

export type Trade = keyof typeof GOODS
export const TRADES = Object.keys(GOODS) as readonly Trade[]

/** A closed shop: a metal shutter, or the folding wooden doors of Al-Rashid Street. */
export const CLOSED = { shutter: 0, doors: 1 } as const
/** Numbers of the trades follow after the two kinds of closed shops. */
export const tradeCode = (trade: Trade): number => TRADES.indexOf(trade) + 2

/** Share of shops that are open. */
export const OPEN = { street: 0.62, promenade: 0.8 } as const
