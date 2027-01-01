import { RIVER } from '@/config/city.ts'
import { DECK_EDGE } from '@/engine/city/build/railings.ts'
import { DECK } from '@/engine/city/build/structures.ts'
import { at } from '@/shared/outline.ts'
import { addBeam } from '../kit/bridge/beams.ts'
import type { Deck } from '../kit/bridge/design.ts'
import { addSheet, floorBetween, solidLine } from '../kit/bridge/footpaths.ts'
import { addFarRoad } from '../kit/bridge/girders.ts'
import { roundEnd } from '../kit/bridge/piers.ts'
import { stationsOf, Track } from '../kit/bridge/track.ts'
import { addCage, type Truss } from '../kit/bridge/truss.ts'
import { Shaper } from '../kit/shaper.ts'
import { smooth } from '../kit/stuff.ts'
import { blockOf, type ModelBuilder, type Solid } from '../model.ts'

const STEEL = smooth('#87929a')
const SHADE = smooth('#5c666c')
const PLATE = smooth('#78838a')
const LACING = smooth('#758087')
const PAVING = smooth('#b9b1a2')
const CONCRETE = smooth('#b5aa95')
const KERB = [smooth('#e4ded0'), smooth('#b0915f')] as const
const LAMP = smooth('#f3ecdc')

/**
 * Three long frames stand on two piers each and reach out past them, and four short ones hang between their ends.
 * Counted in the photo from the air of 2008 and in a video of 2017: 14 fields in a long frame and 5 in a short one,
 * and piers below the uprights 3 and 11. That gives exactly the spans of the sources, 5 times 58 m and 2 times 80 m.
 */
const LONG = { fields: 14, onPiers: [3, 11], ends: [0, 6.2, 8.3, 9.9] } as const
const SHORT = { fields: 5, high: 6.3 } as const
const FRAMES = [SHORT, LONG, SHORT, LONG, SHORT, LONG, SHORT] as const
const FIELDS = FRAMES.reduce((sum, { fields }) => sum + fields, 0)

/** Metres from the middle of the road to the middle of the steel. */
const CAGE = 5.85
/** The only footpath, outside of the steel. It looks down the river, to باب المعظم. */
const PATH = { from: 6.12, to: 8.2, up: 0.22, fence: 8.08 } as const
const KERBS = { from: 5.04, to: 5.6, high: 0.3, stone: 1 } as const
/** Railings, in metres above the road. The one between road and footpath stands on the kerb. */
const RAILS = [
  { aside: 5.5, low: 0.42, top: 1.2, wide: 0.1 },
  { aside: PATH.fence, low: 0.36, top: 1.34, wide: 0.2 },
] as const
const POSTS = 3
/** Steel beams across the bridge below every upright. Their ends can be seen from the river. */
const CROSS_BEAM = { up: -0.97, deep: 0.86, thick: 0.34 } as const
const PIER = {
  /** Half sizes. */
  ...{ half: 1.7, wide: 7.3 },
  top: -1.9,
  /** The opening in its upper part. */
  notch: { wide: 3, deep: 2.6 },
  foot: { out: 0.4, above: 0.8, below: 2.5 },
} as const
/** The walls on both banks, and the low ones that close the corners where the wide ramp meets the narrow bridge. */
const END = { thick: 1.4, north: -7.85, south: 8.25, corner: { thick: 0.5, high: 0.95 } } as const

function framesOf(field: number): Truss[] {
  let start = 0
  return FRAMES.map((frame): Truss => {
    const { fields } = frame
    const tops = Array.from({ length: fields + 1 }, (_, i) => {
      const inwards = Math.min(i, fields - i)
      if (!('ends' in frame)) return inwards === 0 ? 0 : frame.high
      return frame.ends[Math.min(inwards, frame.ends.length - 1)] ?? 0
    })
    const truss = {
      ...{ start, tops, crossed: fields % 2 === 1 },
      onPiers: 'onPiers' in frame ? frame.onPiers : [],
    }
    start += fields * field
    return truss
  })
}

/** جسر الصرافية: you ride inside of its steel. The road itself belongs to the streets of the city. */
export const buildSarafiyaBridge: ModelBuilder = ({ id, x, y, deck: line }, parts) => {
  if (!line) throw new Error(`${id} has no deck`)
  const { points, half, spans } = line
  const turn = Math.atan2(
    at(points, points.length - 1) - at(points, 1),
    at(points, points.length - 2) - at(points, 0),
  )
  const model = new Shaper(parts.main, x, y, turn)
  const [near, far, lattice] = [parts.near, parts.far, parts.lattice].map((mesh) =>
    model.into(mesh),
  ) as [Shaper, Shaper, Shaper]
  const track = new Track(model, line)
  const close = new Track(near, line)
  const field = track.long / FIELDS
  let along = 0
  const piers = spans.slice(0, -1).map((span) => (along += span))

  addCage(
    { main: track, near: close, far: new Track(far, line), lattice },
    {
      ...{ trusses: framesOf(field), field, aside: CAGE },
      ...{ steel: STEEL, plate: PLATE, lacing: LACING },
    },
  )
  addDeck(track, { road: half, slab: half + DECK_EDGE, piers }, field)
  addKerbs(track)
  addRailings(track, close, near, lattice, field)
  addLamps(close, near, field)
  parts.floors.push(...floorBetween(track, model, PATH.from, PATH.to, PATH.up))
  return [
    ...piers.map((place) => addPier(track, model, place)),
    ...addEnds(track, model),
    ...RAILS.flatMap(({ aside, top }) => solidLine(track, model, aside, top)),
    // No railing on this side. The steel itself is in the way, with gaps that are too small for a motorcycle.
    ...solidLine(track, model, -KERBS.to, RAILS[0].top),
  ]
}

/** Everything between the road and the river: the cross beams, the long beams beside the road, and the footpath. */
function addDeck(track: Track, deck: Deck, field: number): void {
  const stations = stationsOf(0, track.long, 6)
  addFarRoad(track, deck, stations)
  for (let i = 0; i <= FIELDS; i++) {
    const place = Math.min(track.long - 0.2, Math.max(0.2, i * field))
    const { up, deep, thick } = CROSS_BEAM
    const beam = { across: [0, 0, 1], thick } as const
    addBeam(
      track,
      {
        ...{ ...beam, deep },
        ...{ from: track.place(place, -CAGE - 0.3, up), to: track.place(place, CAGE + 0.3, up) },
      },
      SHADE,
      true,
    )
    addBeam(
      track,
      {
        ...{ ...beam, deep: 0.42, thick: 0.24 },
        ...{ from: track.place(place, CAGE, -0.36), to: track.place(place, PATH.to - 0.1, -0.36) },
      },
      SHADE,
      true,
    )
  }
  for (const side of [-1, 1])
    track.band(
      stations,
      () => [side * (deck.slab + 0.05), -0.1],
      () => [side * (deck.slab + 0.05), -DECK],
      [0, side, 0],
      SHADE,
    )
  const { from, to, up } = PATH
  const flat = (a: number, b: number, height: number, facing: 1 | -1, stuff = STEEL): void =>
    track.band(
      stations,
      () => [a, height],
      () => [b, height],
      [0, 0, facing],
      stuff,
    )
  flat(from, to, up, 1, PAVING)
  flat(from, to, -0.14, -1, SHADE)
  for (const [aside, facing, low] of [
    [from, -1, -0.14],
    [to, 1, -0.34],
  ] as const)
    track.band(
      stations,
      () => [aside, low],
      () => [aside, up],
      [0, facing, 0],
      STEEL,
    )
  for (const [end, facing] of [
    [0, -1],
    [track.long, 1],
  ] as const)
    track.face(
      [
        track.place(end, from, -0.14),
        track.place(end, to, -0.14),
        track.place(end, to, up),
        track.place(end, from, up),
      ],
      [facing, 0, 0],
      PAVING,
    )
}

/** Kerbs with painted stones, white and yellow-brown in turns. */
function addKerbs(track: Track): void {
  const { from, to, high, stone } = KERBS
  const stones = stationsOf(0, track.long, stone)
  for (const side of [-1, 1])
    stones.slice(1).forEach((end, i) => {
      const piece = [stones[i] ?? 0, end]
      const stuff = KERB[i % 2 ? 1 : 0]
      track.band(
        piece,
        () => [side * from, 0],
        () => [side * (from + 0.08), high],
        [0, -side, 0],
        stuff,
      )
      track.band(
        piece,
        () => [side * (from + 0.08), high],
        () => [side * to, high],
        [0, 0, 1],
        stuff,
      )
    })
}

/** Steel railings with diamonds between two rails, and posts that are only seen from close by. */
function addRailings(
  track: Track,
  close: Track,
  near: Shaper,
  lattice: Shaper,
  field: number,
): void {
  const stations = stationsOf(0, track.long, 6)
  for (const { aside, low, top, wide } of RAILS) {
    for (const [up, high] of [
      [top - 0.08, 0.08],
      [low - 0.05, 0.05],
    ] as const) {
      const [inner, outer] = [aside - wide / 2, aside + wide / 2]
      for (const [edge, facing] of [
        [inner, -1],
        [outer, 1],
      ] as const)
        track.band(
          stations,
          () => [edge, up],
          () => [edge, up + high],
          [0, facing, 0],
          STEEL,
        )
      track.band(
        stations,
        () => [inner, up + high],
        () => [outer, up + high],
        [0, 0, 1],
        STEEL,
      )
    }
    addSheet(track, lattice, { aside, low, top: top - 0.08, stuff: LACING, pattern: 'diamonds' })
    const foot = aside === PATH.fence ? PATH.up : KERBS.high
    for (const along of stationsOf(0, track.long, field / POSTS).slice(1, -1))
      near.box(close.place(along, aside, foot), [0.09, 0.09, top - 0.08 - foot], STEEL)
  }
}

/** Lamps on the northern side, at every second upright, and some below the middle of the frames. */
function addLamps(close: Track, near: Shaper, field: number): void {
  for (let i = 2; i < FIELDS; i += 2) {
    const [foot, head] = [
      close.place(i * field + 0.25, -CAGE + 0.2, 4.1),
      close.place(i * field + 0.25, -CAGE + 1.5, 4.55),
    ]
    near.rod(foot, head, 0.035, SHADE, 5)
    const [right, front, up] = head
    near.box([right, front + 0.25, up - 0.06], [0.24, 0.6, 0.12], SHADE)
    near.box([right, front + 0.25, up - 0.09], [0.18, 0.5, 0.04], LAMP, { floor: true })
  }
}

/** A wide concrete wall with round ends. Its upper part is open in the middle, so that it looks like two short towers. */
function addPier(track: Track, model: Shaper, along: number): Solid {
  const { half, wide, notch, foot } = PIER
  const [right, front, road] = track.place(along, 0, 0)
  const [top, water] = [road + PIER.top, RIVER.level]
  const middle = top - notch.deep
  const whole = (out: number): number[] => [
    ...roundEnd([right, front], half + out, wide + out, 1),
    ...roundEnd([right, front], half + out, wide + out, -1),
  ]
  model.prism([whole(foot.out)], water - foot.below, water + foot.above, CONCRETE, CONCRETE)
  model.prism([whole(0)], water + foot.above, middle, CONCRETE, CONCRETE)
  for (const side of [1, -1] as const) {
    const inner = front + side * notch.wide
    const tower = [
      ...roundEnd([right, front], half, wide, side),
      ...[right + side * half, inner, right - side * half, inner],
    ]
    model.prism([tower], middle, top, CONCRETE, CONCRETE)
    // The steel shoe that the frame stands on.
    model.box([right, front + side * CAGE, top], [1.3, 0.7, -PIER.top - 0.3], SHADE)
  }
  return blockOf(
    model,
    [right - half, front - wide, right + half, front + wide],
    water - foot.below,
    top,
  )
}

/** The walls on both banks, and the corners that lead from the wide ramp into the cage. */
function addEnds(track: Track, model: Shaper): Solid[] {
  const { thick, north, south, corner } = END
  return ([1, -1] as const).flatMap((inwards) => {
    const end = inwards > 0 ? 0 : track.long
    const block = (from: number, to: number, long: number, foot: number, high: number): Solid => {
      const [right, front, road] = track.place(end + (inwards * long) / 2, (from + to) / 2, 0)
      const [wide, low, top] = [to - from, Math.max(-0.5, road + foot), road + high]
      model.box([right, front, low], [long, wide, top - low], CONCRETE)
      return blockOf(
        model,
        [right - long / 2, front - wide / 2, right + long / 2, front + wide / 2],
        low,
        top,
      )
    }
    return [
      block(north, south, thick, -Infinity, -DECK - 0.1),
      block(north, -KERBS.from, corner.thick, -DECK - 0.1, corner.high),
      block(KERBS.from, PATH.from, corner.thick, -DECK - 0.1, corner.high),
      block(PATH.fence - 0.12, south, corner.thick, -DECK - 0.1, RAILS[1].top + 0.05),
    ]
  })
}
