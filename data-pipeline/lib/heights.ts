import { ARCADE } from '../../src/config/facade.ts'
import type { BuildingKind, BuildingStyle } from '../../src/shared/tile.ts'

export interface HeightFacts {
  readonly kind: BuildingKind
  readonly style: BuildingStyle
  readonly area: number
  readonly mainRoad: boolean
  readonly municipality: string | null
  /** A number from 0 to 1 that is always the same for this building. */
  readonly chance: number
}

const FLOOR = 3.4
const PARAPET = 0.9

/** Chance of each number of floors, starting with one floor. Our estimate, until better data exists. */
const FLOORS: Readonly<
  Record<'house' | 'mainRoad' | 'centreMainRoad' | 'large', readonly number[]>
> = {
  house: [0.2, 0.62, 0.18],
  mainRoad: [0.12, 0.38, 0.32, 0.13, 0.05],
  centreMainRoad: [0.03, 0.17, 0.34, 0.26, 0.13, 0.07],
  large: [0.4, 0.35, 0.18, 0.07],
}

export function estimateHeight({
  kind,
  style,
  area,
  mainRoad,
  municipality,
  chance,
}: HeightFacts): number {
  if (kind === 'industrial') return 7
  if (kind === 'worship') return 8
  if (kind === 'monument') return 6
  const centre = municipality === 'rusafa' || municipality === 'karkh'
  const table =
    mainRoad && centre
      ? FLOORS.centreMainRoad
      : mainRoad
        ? FLOORS.mainRoad
        : area > 550
          ? FLOORS.large
          : FLOORS.house
  let left = chance
  let floors = 0
  for (const share of table) {
    floors++
    left -= share
    if (left < 0) break
  }
  // The covered walk is higher than a normal floor, and there is always at least one floor above it.
  const [least, extra] = style === 'arcade' ? [2, ARCADE.height - FLOOR] : [1, 0]
  return Math.round((Math.max(least, floors) * FLOOR + extra + PARAPET) * 10) / 10
}
