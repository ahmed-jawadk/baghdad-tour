import type { Ring } from '@/engine/city/build/lathe.ts'
import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper } from '../kit/shaper.ts'
import { bronze, smooth, type Stuff } from '../kit/stuff.ts'
import { placeStatue, roundOf, type ModelBuilder } from '../model.ts'

/** Dark brown since its restoration. Older photos show it green. */
const METAL: Stuff = { ...bronze, colour: rgb('#4f3b2a') }
const CONCRETE = smooth('#aaa69c')

/** Metres. 8 m in all is the owner's estimate, and every other size was measured in the photo of today. */
const PLINTH = { radius: 2.5, high: 1.6 } as const
const CONE = { foot: 1.45, top: 0.5, high: 0.5 } as const
const BALL = { radius: 1.6, top: 5.7 } as const
const TOP = 7.9

/**
 * Where the lower face looks: to the south, in degrees anticlockwise from east for its right-hand side. In the photo
 * with برج بغداد behind it, the camera stands in the south-south-east and sees that face from its side.
 */
const TURN = (-4 * Math.PI) / 180

/** نصب النسور by ميران السعدي, on its lawn beside ساحة النسور. */
export const buildEagles: ModelBuilder = (site, parts) => {
  const model = new Shaper(parts.main, site.x, site.y, TURN)
  const plinth: readonly Ring[] = [
    [-0.3, PLINTH.radius],
    [PLINTH.high - 0.001, PLINTH.radius],
    [PLINTH.high, PLINTH.radius - 0.001],
    [PLINTH.high + 0.001, 0.02],
  ]
  model.turned([0, 0, 0], plinth, 48, CONCRETE)
  // A low cone of bent plates carries the ball.
  model.turned(
    [0, 0, PLINTH.high],
    [
      [0, CONE.foot],
      [0.06, CONE.foot],
      [0.34, CONE.foot * 0.72],
      [CONE.high, CONE.top],
      [CONE.high + 0.001, 0.02],
    ],
    20,
    METAL,
    { facets: true },
  )
  placeStatue(model, parts, 'eagles', [0, 0, PLINTH.high + CONE.high], METAL)
  return [
    roundOf(model, [0, 0], PLINTH.radius, -0.5, PLINTH.high),
    roundOf(model, [0, 0], BALL.radius, PLINTH.high, BALL.top),
    roundOf(model, [0, 0], 0.9, BALL.top, TOP),
  ]
}
