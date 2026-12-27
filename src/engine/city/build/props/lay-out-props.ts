/**
 * Decides which things stand where on the finished streets: goods in front of the shops, tables with books, chairs of
 * the cafés, planters and benches. Like lots.ts, the picture and the motorcycle both read this.
 */
import { LAYERS } from '@/config/city.ts'
import { FURNITURE, STALLS } from '@/config/street-life.ts'
import type { Trade } from '@/config/goods.ts'
import { distanceToLine, insideRing } from '@/engine/world/geometry.ts'
import { orient } from '@/shared/outline.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import type { RoadPiece, Tile } from '@/shared/tile.ts'
import type { Dresser } from '../dress.ts'
import { surfaceHeight } from '../ground.ts'
import { wallsBehindColumns, type Lot } from '../lots.ts'
import { wallsOf, type Wall } from '../neighbours.ts'
import { isPromenade, type Promenade } from '../promenade.ts'
import { beside } from '../ribbon.ts'
import { shopsAlong } from '../shops.ts'

/** Length, depth and height of each thing. Nothing of it reaches further, so the motorcycle can trust these numbers. */
const SIZES = {
  cafe: [2.1, 1.25, 0.95],
  crates: [1.3, 0.62, 1.1],
  fruit: [1.7, 0.95, 0.95],
  sacks: [1.7, 0.62, 0.7],
  rack: [1.6, 0.5, 1.65],
  shoes: [1.3, 0.5, 1.15],
  trays: [1.5, 0.65, 1],
  rolls: [1.2, 0.45, 1.5],
  pots: [1.6, 0.7, 0.9],
  flowers: [1.4, 0.7, 0.9],
  books: [2.3, 0.95, 1.05],
  /** Books on a cloth on the ground. */
  cloth: [2.6, 1.3, 0.3],
  tea: [1.5, 0.7, 1.4],
  planter: [0.72, 0.72, 0.8],
  bench: [1.5, 0.45, 0.45],
  bin: [0.46, 0.46, 0.8],
} as const satisfies Record<string, readonly [number, number, number]>
export type PropKind = keyof typeof SIZES

export interface Prop {
  readonly kind: PropKind
  /** World metres of its middle, and the height of the ground there. */
  readonly x: number
  readonly y: number
  readonly up: number
  /** Direction of its long side. Its front is on the right of that. */
  readonly turn: number
  readonly length: number
  readonly depth: number
  readonly height: number
  /** From 0 to 1, for everything that makes it different from the next one. */
  readonly seed: number
  readonly trade: Trade
}

const IN_FRONT: Partial<Record<Trade, PropKind>> = {
  groceries: 'crates',
  fruit: 'fruit',
  spices: 'sacks',
  dates: 'sacks',
  clothes: 'rack',
  shoes: 'shoes',
  bread: 'trays',
  sweets: 'trays',
  fabric: 'rolls',
  copper: 'pots',
  flowers: 'flowers',
  books: 'books',
  stationery: 'books',
  cafe: 'cafe',
  food: 'cafe',
  drinks: 'cafe',
}
/** Metres between a shop and the goods in front of it. */
const FROM_WALL = 0.12
/** A table in the street leaves people room to look into the shop. */
const TABLE_FROM_WALL = 0.95
/** Metres between the middle of a column and anything that stands beside it. */
const COLUMN_SPACE = 0.5
const REPEAT = ['planter', 'bench', 'planter', 'bin'] as const

const make = (
  kind: PropKind,
  [x, y]: readonly [number, number],
  up: number,
  turn: number,
  trade: Trade = 'groceries',
): Prop => {
  const [length, depth, height] = SIZES[kind]
  const seed = seededRandom(seedFromPosition(x, y))()
  return { kind, x, y, up, turn, length, depth, height, seed, trade }
}

const pointAt = (
  { ax, ay, bx, by, length, out }: Wall,
  along: number,
  away: number,
): [number, number] => [
  ax + ((bx - ax) * along) / length + out[0] * away,
  ay + ((by - ay) * along) / length + out[1] * away,
]

/** Most tiles have none of these streets, so this returns at once for them. */
export function layOutProps(
  tile: Tile,
  lots: readonly Lot[],
  promenades: readonly Promenade[],
  dresser: Dresser,
): Prop[] {
  const finished = (road: RoadPiece): boolean => isPromenade(road) || road.shops === 'books'
  const streets = [...tile.roads, ...tile.beyond].filter((r) => r.level === 0 && r.kind !== 'path')
  if (!streets.some(finished)) return []
  const props: Prop[] = []

  for (const { building, arcade } of lots) {
    const [outline] = orient(building.rings)
    if (!outline || dresser.isSimple(building, outline)) continue
    const walls = arcade
      ? wallsBehindColumns(arcade).flatMap(({ wall, shops }) => (shops ? [wall] : []))
      : [...wallsOf(outline)].filter((w) => dresser.of(building, outline, w).ground === 'shop')
    for (const wall of walls) {
      const road = dresser.shopStreet(wall)
      if (!road || !finished(road)) continue
      // The houses ask the same question, so goods never stand in front of a closed shop.
      if (dresser.isRestored(wall)) props.push(...goodsAlong(wall, road))
      else props.push(...booksAlong(wall, road, streets))
    }
  }
  const columns = lots.flatMap(({ arcade }) => arcade?.columns ?? [])
  const houses = lots.map(({ building, arcade }) => arcade?.ground ?? building.rings[0] ?? [])
  const isFree = (prop: Prop): boolean => {
    const space = Math.hypot(prop.length, prop.depth) / 2
    return (
      columns.every(([x, y]) => Math.hypot(x - prop.x, y - prop.y) > space + COLUMN_SPACE) &&
      !houses.some((ring) => corners(prop).some(([x, y]) => insideRing(x, y, ring)))
    )
  }
  // Where the pavement is narrow, the columns come first.
  for (const promenade of promenades) props.push(...furnitureAlong(promenade).filter(isFree))
  return props
}

function goodsAlong(wall: Wall, road: RoadPiece): Prop[] {
  const turn = Math.atan2(wall.by - wall.ay, wall.bx - wall.ax)
  return shopsAlong(wall, road.shops, true).flatMap((shop) => {
    const kind = IN_FRONT[shop.trade]
    const middle = (shop.from + shop.to) / 2
    const random = seededRandom(seedFromPosition(...pointAt(wall, middle, 1)))
    if (!shop.open || !kind || random() > STALLS.goods) return []
    const [length, depth] = SIZES[kind]
    const room = (shop.to - shop.from) / 2 - length / 2 - 0.1
    if (room < 0) return []
    // To one side, so the door stays free.
    const along = middle + (random() < 0.5 ? -1 : 1) * room
    const away = depth / 2 + (kind === 'cafe' ? 0.35 : FROM_WALL)
    return [make(kind, pointAt(wall, along, away), LAYERS.pavement, turn, shop.trade)]
  })
}

/** Tables in front of open bookshops. Before a closed one, somebody has spread books on a cloth. */
function booksAlong(wall: Wall, road: RoadPiece, streets: readonly RoadPiece[]): Prop[] {
  const turn = Math.atan2(wall.by - wall.ay, wall.bx - wall.ax)
  return shopsAlong(wall, road.shops, false).flatMap((shop) => {
    const middle = (shop.from + shop.to) / 2
    const random = seededRandom(seedFromPosition(...pointAt(wall, middle, 1)))
    if (random() > (shop.open ? STALLS.tables : STALLS.cloths)) return []
    const kind = shop.open ? 'books' : 'cloth'
    const [length, depth] = SIZES[kind]
    if (shop.to - shop.from < length + 0.2) return []
    const away = (shop.open ? TABLE_FROM_WALL : 0.25) + depth / 2
    const front = pointAt(wall, middle, away + depth / 2)
    if (distanceToLine(...front, road.points) < STALLS.free / 2) return []
    const place = pointAt(wall, middle, away)
    const blocks = [-length / 2, 0, length / 2].some((aside) => {
      const [x, y] = pointAt(wall, middle + aside, away)
      return streets.some(
        // Pieces beyond the border of a tile have no name, but they still sell books.
        (other) => other.shops !== road.shops && surfaceHeight(other, x, y, -0.8) !== null,
      )
    })
    return blocks ? [] : [make(kind, place, LAYERS.roads, turn, 'books')]
  })
}

/** Planters, benches and bins behind both kerbs, and here and there a tea stand. */
function furnitureAlong({ half, pavements }: Promenade): Prop[] {
  return pavements.flatMap(({ side, stops }) => {
    const [first, last] = [stops[0], stops.at(-1)]
    if (!first || !last) return []
    const props: Prop[] = []
    const { every, corner, fromKerb } = FURNITURE
    const start = Math.ceil((first.along + corner) / every)
    for (let spot = start; spot * every < last.along - corner; spot++) {
      const along = spot * every
      const stop = stops.find((s) => s.along >= along)
      if (!stop) break
      const place = beside(stop, side * (half + fromKerb))
      // Their front looks at the street: to the right of the long side.
      const forward = Math.atan2(-stop.leftX, stop.leftY)
      const turn = side === 1 ? forward : forward + Math.PI
      const shifted = side === 1 ? spot : spot + 2
      const isTea =
        Math.floor((along + side * 20) / STALLS.tea) !==
        Math.floor((along + side * 20 - every) / STALLS.tea)
      props.push(
        make(
          isTea ? 'tea' : (REPEAT[shifted % REPEAT.length] ?? 'planter'),
          place,
          LAYERS.pavement,
          turn,
        ),
      )
    }
    return props
  })
}

function corners({ x, y, turn, length, depth }: Prop): [number, number][] {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a = 0, b = 0]) => {
    const [u, v] = [(a * length) / 2, (b * depth) / 2]
    return [x + c * u - s * v, y + s * u + c * v]
  })
}

/** The outline of a thing on the ground: x0, y0, x1, y1, one after the other. */
export const outlineOf = (prop: Prop): number[] => corners(prop).flat()
