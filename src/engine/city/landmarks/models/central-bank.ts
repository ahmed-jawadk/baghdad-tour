import { Shaper } from '../kit/shaper.ts'
import { outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'
import { addPodium } from './central-bank/podium.ts'
import { outlineAt, UP } from './central-bank/plan.ts'
import { addTower } from './central-bank/tower.ts'

/** Towards the river, along the low house. */
const RIVER = [-0.47, 0.88] as const
/** Metres up to which the closed foot of the tower counts as a round column. */
const FOOT = 45

/** برج البنك المركزي العراقي on شارع أبي نواس. The first outline is the tower, the second the low house around it. */
export const buildCentralBank: ModelBuilder = (site, { main, near, signs }) => {
  const ground = outlineOf(site, 1)
  const house = standOn(ground, RIVER, main)
  addPodium(house, house.into(near), house.localRing(ground), house.local(site.x, site.y), signs)
  const tower = new Shaper(main, site.x, site.y, 0)
  addTower(tower, tower.into(near))
  const widest = outlineAt(UP.blades).flatMap(({ from: [east, north] }) => [
    site.x + east,
    site.y + north,
  ])
  return [
    { ring: ground, foot: -0.5, top: UP.foot },
    roundOf(tower, [0, 0], 17, UP.foot, FOOT),
    { ring: widest, foot: FOOT, top: UP.top },
  ]
}
