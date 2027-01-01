import { RIVER } from '@/config/city.ts'
import type { Shaper, Local } from '../kit/shaper.ts'
import { addSlab, type SlabPoint } from '../kit/slab.ts'
import { smooth } from '../kit/stuff.ts'
import { blockOf, outlineOf, standOn, type ModelBuilder, type Solid } from '../model.ts'

const GREEN = smooth('#5f7d6b')
const SHADE = smooth('#50695b')
const ROPE = smooth('#66726a')
const WALK = smooth('#b5ac98')
const CONCRETE = smooth('#a9a294')

/** Metres from the middle of the bridge. The span of 168 m and the 84 m beside it are in the sources. */
const TOWER = 84
const END = 168

/** Metres beside the middle of the road, and above it. The girder hides the railing of the road on its inner side. */
const GIRDER = { from: 7.46, to: 8.36, top: 1, low: -1.5 } as const
const PATH = { to: 10.2, up: 0.15, thick: 0.3 } as const
const FENCE = { rails: [0.45, 0.8, 1.15], every: 4.2, thick: 0.07 } as const

/**
 * Half of a tower, seen along the road: a leg, and the beam above the road with its pointed opening. Its height of
 * 16.7 m was worked out from the photo of 2011, with the width of the bridge as the scale.
 */
const LEG = { inner: 7.5, outer: 8.95, top: 8.75, deep: 1.7 } as const
const HIGH = 16.7
const OPENING: readonly SlabPoint[] = [
  [LEG.inner, 12.2],
  [6.4, 13.7],
  [0, 15],
  [-6.4, 13.7],
  [-LEG.inner, 12.2],
]

/** The cable is highest on the towers. `low` is in the middle of the bridge and `end` where it is held, both above the road. */
const CABLE = { aside: 8.05, top: HIGH - 0.1, low: 1.9, end: 1.25, thick: 0.2, pieces: 14 } as const
/** Two ropes side by side every 8.4 m, as counted in the photo. */
const ROPES = { every: 8.4, apart: 0.22, thick: 0.045, shortest: 0.5 } as const
/** Two piers stand in the river, pointed like a ship. Half sizes in metres, and the height of the top above the water. */
const PIER = { long: 3, wide: 11, tip: 14, above: 1.8, below: 2.5 } as const

/** Height of a cable above the road. Both parts of it hang in the same curve. */
function cableAt(right: number): number {
  const away = Math.abs(right)
  const rise = CABLE.top - CABLE.low
  if (away <= TOWER) return CABLE.low + rise * (away / TOWER) ** 2
  const share = (away - TOWER) / (END - TOWER)
  return CABLE.top + (CABLE.end - CABLE.top) * share - rise * share * (1 - share)
}

/** الجسر المعلق: two cables over two towers in the Tigris. The road itself belongs to the streets of the city. */
export const buildSuspensionBridge: ModelBuilder = (site, { main }) => {
  const model = standOn(outlineOf(site), [1, 0], main)
  for (const side of [-1, 1]) {
    addDeckSide(model, site.up, side)
    addCable(model, site.up, side * CABLE.aside)
  }
  return [
    ...[-TOWER, TOWER].flatMap((right) => addTower(model, right, site.up)),
    ...[-1, 1].map((side) => {
      const [from, to] = [GIRDER.from * side, GIRDER.to * side]
      const block = [-END, Math.min(from, to), END, Math.max(from, to)] as const
      return blockOf(model, block, site.up + GIRDER.low, site.up + GIRDER.top)
    }),
  ]
}

function addDeckSide(model: Shaper, deck: number, side: number): void {
  const long = END * 2
  const { from, to, top, low } = GIRDER
  const middle = (side * (from + to)) / 2
  model.box([0, middle, deck + low], [long, to - from, top - low], GREEN, { floor: true })
  const wide = PATH.to - to
  const path = side * (to + wide / 2)
  model.box([0, path, deck + PATH.up - PATH.thick], [long, wide, PATH.thick], WALK, { floor: true })
  const fence = side * (PATH.to - FENCE.thick)
  const foot = deck + PATH.up
  for (const up of FENCE.rails)
    model.box([0, fence, foot + up - FENCE.thick], [long, FENCE.thick, FENCE.thick], GREEN, {
      floor: true,
    })
  const posts = Math.round(long / FENCE.every)
  for (let i = 0; i <= posts; i++)
    model.box(
      [-END + (long * i) / posts, fence, foot],
      [FENCE.thick, FENCE.thick * 1.6, FENCE.rails[2]],
      SHADE,
    )
}

function addCable(model: Shaper, deck: number, front: number): void {
  const place = (right: number): Local => [right, front, deck + cableAt(right)]
  const pieces = (CABLE.pieces * END * 2) / TOWER
  const step = (END * 2) / pieces
  for (let i = 0; i < pieces; i++)
    model.rod(place(-END + i * step), place(-END + (i + 1) * step), CABLE.thick, GREEN, 7)
  // The end of the cable lies in a housing on the girder. Without anchors in the soft ground, the deck holds it.
  for (const side of [-1, 1]) {
    const housing: readonly SlabPoint[] = [
      [END - 13, GIRDER.top],
      [END, GIRDER.top],
      [END, CABLE.end + 0.25],
      [END - 13, cableAt(END - 13) + 0.3],
    ]
    addSlab(model.at(0, front), deck, {
      ...{ stuff: GREEN, side: SHADE, deep: () => 0.7 },
      points: side > 0 ? housing : housing.map(([r, up]): SlabPoint => [-r, up]).reverse(),
    })
  }
  const count = Math.round(END / ROPES.every)
  for (let i = -count; i <= count; i++) {
    const right = i * ROPES.every
    const up = cableAt(right)
    const onTower = Math.abs(Math.abs(right) - TOWER) < 1
    if (onTower || Math.abs(right) > END - 13 || up - GIRDER.top < ROPES.shortest) continue
    // A clamp holds both ropes on the cable, and each of them ends in a shoe on the girder.
    model.rod(place(right - 0.35), place(right + 0.35), CABLE.thick * 1.35, SHADE, 7)
    for (const aside of [-ROPES.apart, ROPES.apart]) {
      const foot: Local = [right + aside, front, deck + GIRDER.top]
      model.rod(foot, [foot[0], front, deck + cableAt(foot[0])], ROPES.thick, ROPE, 4)
      model.rod(foot, [foot[0], front, foot[2] + 0.45], 0.1, SHADE, 5, 0.05)
    }
  }
}

function addTower(model: Shaper, right: number, deck: number): Solid[] {
  // Here "right" runs across the bridge.
  const tower = model.at(right, 0, Math.PI / 2)
  const { inner, outer, top, deep } = LEG
  const foot = GIRDER.low
  addSlab(tower, deck, {
    ...{ stuff: GREEN, side: SHADE, deep: () => deep },
    points: [
      [-outer, foot],
      [-inner, foot],
      ...[...OPENING].reverse(),
      [inner, foot],
      [outer, foot],
      [top, HIGH],
      [-top, HIGH],
    ],
  })
  for (const side of [-1, 1]) {
    // The cable lies in a saddle on the leg.
    tower.box([side * CABLE.aside, 0, deck + HIGH - 0.05], [0.9, deep * 0.9, 0.35], SHADE)
    addTopRail(tower, side * deep * 0.42, deck + HIGH)
  }
  const water = RIVER.level
  const { long, wide, tip, above, below } = PIER
  model.prism(
    [[-long, wide, 0, tip, long, wide, long, -wide, 0, -tip, -long, -wide].map(shifted(right))],
    water - below,
    water + above,
    CONCRETE,
    CONCRETE,
  )
  const middle = (inner + outer) / 2
  const block = water + above
  for (const side of [-1, 1])
    model.box([right, side * middle, block], [3.6, 3, deck + foot - block], CONCRETE)
  return [-1, 1].map((side) =>
    blockOf(
      tower,
      [
        Math.min(side * inner, side * outer),
        -deep / 2,
        Math.max(side * inner, side * outer),
        deep / 2,
      ],
      deck + foot,
      deck + HIGH,
    ),
  )
}

/** Moves an outline along the bridge. */
const shifted =
  (right: number) =>
  (value: number, i: number): number =>
    i % 2 === 0 ? value + right : value

/** People can walk on the beam, behind a thin rail. */
function addTopRail(tower: Shaper, front: number, up: number): void {
  const half = LEG.inner
  for (const high of [0.5, 0.95])
    tower.rod([-half, front, up + high], [half, front, up + high], 0.035, SHADE, 4)
  for (let i = 0; i <= 8; i++) {
    const right = -half + (half * 2 * i) / 8
    tower.rod([right, front, up], [right, front, up + 0.95], 0.035, SHADE, 4)
  }
}
