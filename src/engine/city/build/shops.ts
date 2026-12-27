import { CLOSED, OPEN, tradeCode, type Trade } from '@/config/goods.ts'
import { FACADE } from '@/config/facade.ts'
import { signPicture, SIGNS } from '@/content/shop-signs.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import type { ShopStreet } from '@/shared/tile.ts'
import type { Wall } from './neighbours.ts'

/** One shop in a row along a wall. */
export interface Shop {
  /** Metres along the wall. */
  readonly from: number
  readonly to: number
  /** Number of its sign on the sign sheet. */
  readonly picture: number
  readonly trade: Trade
  readonly open: boolean
}

/**
 * The shops along a wall. The sign, the window and the goods in front of the door ask separately, and the same wall
 * always gives the same answer.
 */
export function shopsAlong(wall: Wall, street: ShopStreet, promenade: boolean): Shop[] {
  // The shader divides the wall in the same way.
  const count = Math.max(1, Math.floor(wall.length / FACADE.bays.shop))
  const width = wall.length / count
  const random = seededRandom(seedFromPosition(wall.ax + wall.bx, wall.ay + wall.by))
  let last = -1
  return Array.from({ length: count }, (_, i): Shop => {
    let picture = signPicture(street, random())
    // Two shops of the same kind side by side would look like a copy.
    if (picture === last) picture = signPicture(street, random())
    last = picture
    return {
      ...{ from: i * width, to: (i + 1) * width, picture },
      trade: SIGNS[picture]?.trade ?? 'groceries',
      open: random() < (promenade ? OPEN.promenade : OPEN.street),
    }
  })
}

/** Lies above the height of every building, so one number can carry both. */
const CODE = 1000
/** Added when columns and a floor stand in front of the shop, so less light gets in. */
const COVERED = 64

/** What the shader has to know about a shop, together with the height of its building. */
export const packShop = (
  shop: Shop,
  height: number,
  { covered, restored }: { readonly covered: boolean; readonly restored: boolean },
): number => {
  const closed = restored ? CLOSED.doors : CLOSED.shutter
  const code = shop.open ? tradeCode(shop.trade) : closed
  return height + (code + (covered ? COVERED : 0)) * CODE
}
export const SHOP_PACKING = { code: CODE, covered: COVERED } as const
