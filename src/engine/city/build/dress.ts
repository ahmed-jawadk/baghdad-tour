import { findPlain } from '@/engine/world/plain-buildings.ts'
import { isThin, turn } from '@/shared/outline.ts'
import type { Building, RoadPiece, ShopStreet, Tile } from '@/shared/tile.ts'
import type { Lot } from './lots.ts'
import type { Surface } from './mesh-writer.ts'
import { Neighbours, Streets, type Wall } from './neighbours.ts'
import { isPromenade } from './promenade.ts'

/** Lower than this is a plinth or a kerb, and has no low wall around its roof. */
const LOWEST_ROOF = 2.6
/** Metres between a shop window and the edge of its street. */
const SHOP_REACH = 14
const PUBLIC = ['school', 'health', 'hotel', 'civic']

/** What a wall shows at street level and above it. */
export interface Dress {
  readonly ground: Surface
  readonly upper: Surface
  readonly shops: ShopStreet
}
export const BLANK: Dress = { ground: 'plain', upper: 'plain', shops: 'none' }

/** Streets where shops may open their doors. */
const shopStreets = (roads: readonly RoadPiece[]): RoadPiece[] =>
  roads.filter((r) => r.level === 0 && !r.heights && r.shops !== 'none')

/** Decides what each wall of a tile shows. The houses and the goods in front of the shops both ask here. */
export class Dresser {
  readonly neighbours: Neighbours
  private readonly plain: ReadonlySet<Building>
  private readonly shopping: Streets

  constructor(tile: Tile, lots: readonly Lot[]) {
    const buildings = lots.map((lot) => lot.building)
    this.neighbours = new Neighbours(buildings)
    this.plain = findPlain(buildings)
    this.shopping = new Streets(shopStreets([...tile.roads, ...tile.beyond]))
  }

  /** Sheds, walls and monuments have no windows. */
  isSimple(building: Building, outline: readonly number[]): boolean {
    return this.plain.has(building) || isThin(outline) || building.height < LOWEST_ROOF
  }

  /** The street with shops that a wall looks at. */
  shopStreet(wall: Wall): RoadPiece | null {
    return this.shopping.facing(wall, SHOP_REACH)?.road ?? null
  }

  /** True where a wall looks at a promenade, and so belongs to the restored part of the street. */
  isRestored(wall: Wall): boolean {
    const street = this.shopStreet(wall)
    return street !== null && isPromenade(street)
  }

  /** Walls against a neighbour stay blank, as they are in Baghdad. Shops only open towards a street with shops. */
  of(building: Building, outline: readonly number[], wall: Wall): Dress {
    if (wall.length < 2.2 || this.neighbours.touches(wall, building, 1.6)) return BLANK
    const { kind, height, style } = building
    const same = (surface: Surface): Dress => ({ ground: surface, upper: surface, shops: 'none' })
    if (kind === 'industrial') return same('industrial')
    const large = height > 16 || turn(outline) / 2 > 1100
    const upper = style === 'old' ? 'old' : large || PUBLIC.includes(kind) ? 'office' : 'house'
    if (kind === 'school' || kind === 'health') return same(upper)
    const shops = this.shopStreet(wall)?.shops
    if (!shops) return same(upper)
    return { ground: 'shop', upper: upper === 'house' ? 'shop' : upper, shops }
  }
}
