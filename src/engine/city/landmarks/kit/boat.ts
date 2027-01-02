/** Boats on دجلة: one hull for all of them, from a small بلم to a ferry. */
import type { Local, Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

export interface BoatLook {
  readonly long: number
  readonly wide: number
  /** Metres from the water to the edge in the middle of the boat, and how much higher the bow and the stern are. */
  readonly side: number
  readonly bow: number
  readonly stern: number
  readonly roof: {
    /** Metres above the floor, and the shares of the boat where it begins and ends, counted from the stern. */
    readonly high: number
    readonly from: number
    readonly to: number
  }
  readonly stuff: {
    readonly hull: Stuff
    readonly upper: Stuff
    readonly edge: Stuff
    readonly inside: Stuff
    readonly bench: Stuff
    readonly frame: Stuff
    readonly roof: Stuff
    readonly motor: Stuff
  }
}

const STATIONS = 14
/** Metres from the water down to the keel, and up to the floor. */
const DRAUGHT = 0.35
const FLOOR = 0.06
const PLANK = 0.07

const minus = (a: Local, b: Local): Local => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

/** A flat piece with four corners that looks towards `way`, whatever the order of its corners. */
export function panelTowards(
  model: Shaper,
  corners: readonly [Local, Local, Local, Local],
  way: Local,
  stuff: Stuff,
): void {
  const [p, q] = [minus(corners[2], corners[0]), minus(corners[1], corners[0])]
  const facing =
    (p[1] * q[2] - p[2] * q[1]) * way[0] +
    (p[2] * q[0] - p[0] * q[2]) * way[1] +
    (p[0] * q[1] - p[1] * q[0]) * way[2]
  model.face(facing >= 0 ? corners : [...corners].reverse(), stuff)
}

/** The boat lies along the model, its bow on the right. The model stands on the water. */
export function addBoat(model: Shaper, water: number, look: BoatLook): void {
  const { long, wide, side, bow, stern, stuff } = look
  const along = (share: number): number => (share - 0.5) * long
  /** Half of its width: a flat stern, and a bow that ends almost in a point. */
  const half = (share: number): number =>
    (wide / 2) *
    (share < 0.45 ? 0.78 + 0.22 * Math.sin((share / 0.45) * (Math.PI / 2)) : bowWidth(share))
  const edge = (share: number): number =>
    side +
    bow * Math.max(0, (share - 0.4) / 0.6) ** 2 +
    stern * Math.max(0, (0.4 - share) / 0.4) ** 2
  const keel = (share: number): number =>
    -DRAUGHT + (DRAUGHT + 0.1) * Math.max(0, (share - 0.72) / 0.28) ** 2
  const at = (
    share: number,
    hand: number,
    part: 'keel' | 'belly' | 'edge' | 'inner' | 'floor',
  ): Local => {
    const b = half(share)
    const [out, up] = {
      keel: [b * 0.3, keel(share)],
      belly: [b * 0.9, Math.max(keel(share) + 0.06, edge(share) * 0.4)],
      edge: [b, edge(share)],
      inner: [Math.max(0.02, b - PLANK), edge(share)],
      floor: [
        Math.max(0.02, b * 0.7 - PLANK),
        Math.min(edge(share), Math.max(FLOOR, keel(share) + 0.1)),
      ],
    }[part] as [number, number]
    return [along(share), hand * out, water + up]
  }
  for (let i = 0; i < STATIONS; i++) {
    const [a, b] = [i / STATIONS, (i + 1) / STATIONS]
    for (const hand of [-1, 1]) {
      const strip = (
        low: Parameters<typeof at>[2],
        high: Parameters<typeof at>[2],
        way: Local,
        what: Stuff,
      ): void =>
        panelTowards(
          model,
          [at(a, hand, low), at(b, hand, low), at(b, hand, high), at(a, hand, high)],
          way,
          what,
        )
      strip('keel', 'belly', [0, hand, -0.5], stuff.hull)
      strip('belly', 'edge', [0, hand, 0], stuff.upper)
      strip('inner', 'edge', [0, 0, 1], stuff.edge)
      strip('floor', 'inner', [0, -hand, 0.3], stuff.inside)
      // A wooden strip along the outside, just below the edge.
      const rail = (share: number, up: number, out: number): Local => [
        along(share),
        hand * (half(share) + out),
        water + edge(share) + up,
      ]
      panelTowards(
        model,
        [rail(a, -0.09, 0.03), rail(b, -0.09, 0.03), rail(b, 0, 0.03), rail(a, 0, 0.03)],
        [0, hand, 0],
        stuff.edge,
      )
      panelTowards(
        model,
        [rail(a, 0, 0), rail(b, 0, 0), rail(b, 0, 0.03), rail(a, 0, 0.03)],
        [0, 0, 1],
        stuff.edge,
      )
    }
    panelTowards(
      model,
      [at(a, -1, 'floor'), at(b, -1, 'floor'), at(b, 1, 'floor'), at(a, 1, 'floor')],
      [0, 0, 1],
      stuff.inside,
    )
  }
  // The flat stern, and the small cut at the tip of the bow.
  for (const [share, way] of [
    [0, -1],
    [1, 1],
  ] as const) {
    const [low, high] = [-1, 1].map((hand) => [
      at(share, hand, 'keel'),
      at(share, hand, 'edge'),
    ]) as [[Local, Local], [Local, Local]]
    panelTowards(model, [low[0], high[0], high[1], low[1]], [way, 0, 0], stuff.upper)
    panelTowards(model, [low[0], high[0], high[1], low[1]], [-way, 0, 0], stuff.inside)
  }
  // Benches from side to side.
  const benches = Math.max(3, Math.round(long / 1.7))
  for (let i = 0; i < benches; i++) {
    const share = 0.2 + (0.55 * i) / (benches - 1)
    model.box(
      [along(share), 0, water + FLOOR + 0.26],
      [0.34, (half(share) - PLANK) * 1.86, 0.05],
      stuff.bench,
      { floor: true },
    )
  }
  addRoof(model, water, look, { along, half, edge })
  const back = along(0) - 0.14
  model.box([back, 0, water + edge(0) - 0.3], [0.34, 0.32, 0.62], stuff.motor)
  model.box([back, 0, water - 0.5], [0.12, 0.1, edge(0) + 0.3], stuff.motor)
}

const bowWidth = (share: number): number => {
  const t = (share - 0.45) / 0.55
  return Math.max(0.1, Math.sqrt(Math.max(0, 1 - t ** 2.6)))
}

interface Lines {
  readonly along: (share: number) => number
  readonly half: (share: number) => number
  readonly edge: (share: number) => number
}

/** Cloth or a sheet on thin posts, a little higher in the middle. */
function addRoof(
  model: Shaper,
  water: number,
  { roof, stuff }: BoatLook,
  { along, half, edge }: Lines,
): void {
  const { from, to, high } = roof
  const top = water + high
  const posts = [from, (from + to) / 2, to]
  const wide = Math.min(half(from), half(to)) - 0.05
  for (const share of posts)
    for (const hand of [-1, 1])
      model.rod(
        [along(share), hand * (half(share) - 0.06), water + edge(share) - 0.1],
        [along(share), hand * wide, top],
        0.022,
        stuff.frame,
        5,
      )
  const bands = [-1, -0.45, 0.45, 1]
  const up = (band: number): number => top + 0.16 * (1 - band * band)
  for (let i = 0; i + 1 < bands.length; i++) {
    const [p, q] = [bands[i] ?? 0, bands[i + 1] ?? 0]
    const reach = 0.12
    const [a, b] = [along(from) - reach, along(to) + reach]
    const piece = (lower: number): readonly [Local, Local, Local, Local] => [
      [a, p * (wide + 0.1), up(p) - lower],
      [b, p * (wide + 0.1), up(p) - lower],
      [b, q * (wide + 0.1), up(q) - lower],
      [a, q * (wide + 0.1), up(q) - lower],
    ]
    panelTowards(model, piece(0), [0, 0, 1], stuff.roof)
    panelTowards(model, piece(0.02), [0, 0, -1], stuff.roof)
  }
  for (const hand of [-1, 1])
    model.rod([along(from), hand * wide, top], [along(to), hand * wide, top], 0.022, stuff.frame, 5)
}
