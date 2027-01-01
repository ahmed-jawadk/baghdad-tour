import { ROAD } from '@/engine/ride/ride-data.ts'
import { addLantern } from '../../kit/bridge/lamps.ts'
import { addSheet, floorBetween, solidLine } from '../../kit/bridge/footpaths.ts'
import { stationsOf, Track } from '../../kit/bridge/track.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { smooth } from '../../kit/stuff.ts'
import type { Solid } from '../../model.ts'
import { GABLE } from './sizes.ts'

const PAVING = smooth('#9b9589')
const PALE = smooth('#d0c6b2')
const BROWN = smooth('#a8947a')
const WHITE = smooth('#e8e5dd')
const SIDE = smooth('#cdc2ac')
const IRON = smooth('#26282a')

/** Metres in front of the gable: where the slope begins, where it meets the street, and the middle of that street. */
const LONG = { level: 6, street: 81, middle: 83.4 } as const
/** Metres from the middle: the lane, the railing and the edge. */
const WIDE = { lane: 3.4, fence: 5.15, edge: 5.35 } as const
/** The step on both sides, painted in turns. Low enough for a wheel. */
const STEP = { high: 0.16, stone: 0.8 } as const
const RAIL = { foot: 0.25, top: 1.25, post: 3 } as const
const LANTERN = { every: 6, high: 2.35 } as const
/** The lowest place of the slope, just below the surface of the street. */
const LOW = 0.05

interface DrivewayParts {
  readonly main: Shaper
  readonly fine: Shaper
  readonly lattice: Shaper
  readonly floors: number[]
}

/** The raised way from the street to the door, between white railings with many dark lanterns. */
export function addDriveway(
  model: Shaper,
  { main, fine, lattice, floors }: DrivewayParts,
): Solid[] {
  const { level, street, middle } = LONG
  // Everything on it follows one line from the door to the street, like a bridge.
  const turned = (shaper: Shaper): Shaper => shaper.at(0, 0, -Math.PI / 2)
  const own = turned(main)
  const upAt = (away: number): number =>
    Math.max(LOW, GABLE.deck + ((LOW - GABLE.deck) * Math.max(0, away - level)) / (76 - level))
  const trackTo = (end: number): Track => {
    const stops = [GABLE.out, level, 30, 55, 76, end]
    const points = stops.flatMap((away) => model.world([0, away, 0]).slice(0, 2))
    return new Track(own, { points, heights: stops.map(upAt), half: WIDE.lane, spans: [] })
  }
  const [track, ride] = [trackTo(street), trackTo(middle)]
  // The step ends before the street, so that nobody has to climb it there.
  const beside = trackTo(street - 2.5)
  const stations = stationsOf(0, track.long, 6)
  track.band(
    stations,
    () => [-WIDE.edge, 0],
    () => [WIDE.edge, 0],
    [0, 0, 1],
    PAVING,
  )
  for (const side of [1, -1]) {
    track.band(
      stations,
      () => [side * WIDE.edge, -2],
      () => [side * WIDE.edge, 0],
      [0, side, 0],
      SIDE,
    )
    addStep(beside, side)
    for (const up of [RAIL.foot, RAIL.top]) addRail(beside, side, up)
    addSheet(beside, turned(lattice), {
      ...{ aside: side * WIDE.fence, low: RAIL.foot + 0.06, top: RAIL.top },
      ...{ stuff: WHITE, pattern: 'diamonds' },
    })
    for (const along of stationsOf(0.3, beside.long - 0.2, RAIL.post))
      turned(fine).box(
        beside.place(along, side * WIDE.fence, 0),
        [0.14, 0.14, RAIL.top + 0.08],
        WHITE,
      )
    for (const along of stationsOf(1.2, beside.long - 0.2, LANTERN.every)) {
      const [right, front, up] = beside.place(along, side * WIDE.fence, 0)
      own.rod([right, front, up], [right, front, up + LANTERN.high], 0.07, WHITE, 6)
      addLantern(turned(fine), [right, front, up + LANTERN.high], IRON)
    }
  }
  const firm = ROAD.sloped | ROAD.firm
  floors.push(
    ...floorBetween(ride, own, -WIDE.lane, WIDE.lane, 0, firm),
    ...[1, -1].flatMap((side) =>
      floorBetween(beside, own, side * WIDE.lane, side * WIDE.edge, STEP.high),
    ),
  )
  return [1, -1].flatMap((side) => solidLine(beside, own, side * WIDE.fence, RAIL.top))
}

function addStep(track: Track, side: number): void {
  const stations = stationsOf(0, track.long, STEP.stone)
  stations.slice(1).forEach((end, i) => {
    const piece = [stations[i] ?? 0, end]
    const stuff = i % 2 ? BROWN : PALE
    const { lane, edge } = WIDE
    track.band(
      piece,
      () => [side * lane, 0],
      () => [side * lane, STEP.high],
      [0, -side, 0],
      stuff,
    )
    track.band(
      piece,
      () => [side * lane, STEP.high],
      () => [side * (edge + 0.02), STEP.high],
      [0, 0, 1],
      stuff,
    )
    track.band(
      piece,
      () => [side * (edge + 0.02), -0.05],
      () => [side * (edge + 0.02), STEP.high],
      [0, side, 0],
      SIDE,
    )
  })
}

/** A white bar along the railing. */
function addRail(track: Track, side: number, up: number): void {
  const [inner, outer, top] = [WIDE.fence - 0.05, WIDE.fence + 0.05, up + 0.09]
  const stations = stationsOf(0, track.long, 6)
  track.band(
    stations,
    () => [side * inner, top],
    () => [side * outer, top],
    [0, 0, 1],
    WHITE,
  )
  for (const [aside, out] of [
    [inner, -side],
    [outer, side],
  ] as const)
    track.band(
      stations,
      () => [side * aside, up],
      () => [side * aside, top],
      [0, out, 0],
      WHITE,
    )
}
