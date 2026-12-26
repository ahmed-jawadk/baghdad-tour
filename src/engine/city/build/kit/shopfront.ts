import { AWNING_COLOURS, FACADE, IRON_COLOUR, SIGN, SIGN_PAINTS } from '@/config/facade.ts'
import { badgePicture, signPicture } from '@/content/shop-signs.ts'
import type { ShopStreet } from '@/shared/tile.ts'
import { rgb } from '../mesh-writer.ts'
import { pickFrom, shade, type WallFrame } from './wall-frame.ts'

/** Signs and awnings of the shops along one wall. In a covered walk there is no sun, so nobody needs an awning. */
export function addShopfronts(
  frame: WallFrame,
  street: ShopStreet,
  {
    covered,
    height,
    balcony,
  }: {
    readonly covered: boolean
    readonly height: number
    /** The part of the wall under a shanasheel, where no small sign fits. */
    readonly balcony: readonly [from: number, to: number] | null
  },
  random: () => number,
): void {
  const { length } = frame.wall
  const bays = Math.max(1, Math.floor(length / FACADE.bays.shop))
  const width = length / bays
  let last = -1
  for (let bay = 0; bay < bays; bay++) {
    const middle = (bay + 0.5) * width
    const paint = pickFrom(SIGN_PAINTS, random)
    const [board, accent] = [rgb(paint.board), rgb(paint.writing)]
    // Two shops of the same kind side by side would look like a copy.
    let picture = signPicture(street, random())
    if (picture === last) picture = signPicture(street, random())
    last = picture
    // A narrow shop gets a lower sign, so the writing is never squeezed.
    const wide = Math.min(width * 0.95, SIGN.height * SIGN.shape)
    frame.add(
      middle,
      SIGN.depth / 2,
      SIGN.bottom,
      [wide, SIGN.depth, Math.min(SIGN.height, wide / (SIGN.shape - 0.5))],
      board,
      { finish: 'sign', picture, accent },
    )
    if (covered) continue
    if (random() < 0.42) {
      const cloth = rgb(pickFrom(AWNING_COLOURS, random))
      const stripes = random() < 0.55 ? rgb('#e9dfc8') : cloth
      // The upper edge stays below the sign, so everybody can read it.
      frame.add(middle, 0.8, SIGN.bottom - 0.32, [width * 0.92, 1.5, 0.05], cloth, {
        finish: 'cloth',
        lean: 0.46,
        accent: stripes,
      })
      frame.addFine(middle, 1.54, SIGN.bottom - 0.76, [width * 0.92, 0.03, 0.24], cloth, {
        finish: 'cloth',
        accent: stripes,
      })
    }
    const { small } = SIGN
    if (height > small.bottom + small.size + 0.4 && random() < small.share) {
      const along = middle + (random() - 0.5) * width * 0.6
      if (balcony && along > balcony[0] - 0.4 && along < balcony[1] + 0.4) continue
      const other = pickFrom(SIGN_PAINTS, random)
      frame.addAcross(along, 0.68, small.bottom, [small.size, 0.1, small.size], rgb(other.board), {
        finish: 'badge',
        picture: badgePicture(street, random()),
        accent: rgb(other.writing),
      })
      frame.addFine(
        along,
        0.35,
        small.bottom + small.size,
        [0.05, 0.7, 0.05],
        shade(rgb(IRON_COLOUR), 1.2),
      )
    }
  }
}
