import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper } from '../kit/shaper.ts'
import { bronze, smooth, type Stuff } from '../kit/stuff.ts'
import { placeStatue, roundOf, type ModelBuilder } from '../model.ts'

const MAN: Stuff = { ...bronze, colour: rgb('#26292b') }
const GRANITE = smooth('#8f8883')
/** Pale stone. Inside the cuts it is as dark as in the photos. */
const SEAL: Stuff = { ...smooth('#d3c6ab'), cut: rgb('#3d3226') }

/** Radius and height of the round steps. The three lower ones are on the map, and they are the scale of all photos. */
const STEPS = [
  [5.25, 0.5],
  [4.2, 0.33],
  [3, 0.33],
  [1.74, 0.33],
] as const
const TOP = STEPS.reduce((sum, [, high]) => sum + high, 0)

/** The falling seal reaches this far to the right and up, above the steps. */
const SEAL_REACH = { right: 0.7, radius: 1.6, high: 5.9 } as const

/** إنقاذ الثقافة: a man with five arms holds up a broken cylinder seal. */
export const buildSavingCulture: ModelBuilder = (site, parts) => {
  // The man stands in the south. In one photo the Ferris wheel of متنزه الزوراء is behind him, a little to the right.
  const model = new Shaper(parts.main, site.x, site.y, (-104 * Math.PI) / 180)
  let up = 0
  for (const [radius, high] of STEPS) {
    model.turned(
      [0, 0, up === 0 ? -0.3 : up],
      stepOutline(radius, up === 0 ? high + 0.3 : high),
      48,
      GRANITE,
    )
    up += high
  }
  placeStatue(model, parts, 'seal', [0, 0, TOP], SEAL)
  placeStatue(model, parts, 'man', [0, 0, TOP], MAN)
  return [
    roundOf(model, [0, 0], STEPS[0][0], -0.5, STEPS[0][1]),
    roundOf(model, [0, 0], STEPS[1][0], STEPS[0][1], TOP),
    roundOf(model, [SEAL_REACH.right, 0], SEAL_REACH.radius, TOP, TOP + SEAL_REACH.high),
  ]
}

/** The edge has two rings in the same place, so that the light shows it as a sharp corner. */
const stepOutline = (radius: number, high: number): (readonly [number, number])[] => [
  [0, radius],
  [high - 0.001, radius],
  [high, radius - 0.001],
  [high + 0.001, 0.02],
]
