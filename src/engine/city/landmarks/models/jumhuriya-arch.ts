import { Facade } from '../kit/facade.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { polished, smooth, type Stuff } from '../kit/stuff.ts'
import { blockOf, type ModelBuilder } from '../model.ts'

const CREAM = smooth('#dcc69c')
const SHADE = smooth('#b7a37c')
const CONCRETE = smooth('#aaa497')
const RED = smooth('#b5333d')
const WHITE = smooth('#ebe8e0')
const BLACK = smooth('#2c2e31')
const PURPLE = polished('#8b73b5')

/** Metres from the middle of the arch, and above the road. */
type Point = readonly [right: number, up: number]

/** All sizes were measured in a press photo from the front. The 21 m on the map are its scale. */
const BEAM = {
  tip: [0.6, 11.7],
  inner: [8.75, 2.7],
  outer: [10.45, 2.8],
  top: [10.45, 3.47],
} as const
/** The sunken panel with the colours of the flag: where it ends in a point, and its foot. */
const PANEL = { point: [3.04, 9.44], from: 8.9, to: 10.36, foot: 3.12 } as const
/** Where each colour begins and ends, as a share of the foot of the panel. */
const STRIPES = [
  [BLACK, 0, 0.31],
  [WHITE, 0.31, 0.75],
  [RED, 0.75, 1],
] as const
const SUNKEN = 0.12
/** Metres along the bridge. The map shows that a beam is deep at its foot and thin in the middle of the bridge. */
const DEEP = { foot: 3.6, tip: 0.7 } as const

/** The square that stands on its corner. `half`, `lip` and `glass` are metres from its middle to a corner. */
const SQUARE = { up: 9.46, half: 1.57, lip: 1.12, glass: 1, deep: 0.8 } as const
/** Three bars hold the square on each side. `starts` are shares of its upper edge. */
const BARS = { starts: [0.3, 0.53, 0.76], long: 0.88, thick: 0.23, deep: 0.45 } as const
/** Height and radius. */
const SPIKE = [
  [11, 0.04],
  [11.42, 0.34],
  [13.2, 0.01],
] as const
/** The slim posts below each foot, and the ledge beside the bridge that carries them. */
const POST = { right: 9.72, thick: 0.4, apart: 2.2 } as const
const LEDGE = { from: 8.6, to: 10.45, below: 0.12, thick: 0.6 } as const

/** قوس جسر الجمهورية: two beams in the colours of the flag that lean towards each other above the road. */
export const buildJumhuriyaArch: ModelBuilder = (site, { main }) => {
  // Straight across the bridge. The front looks to ساحة التحرير, and the back is the same.
  const model = new Shaper(main, site.x, site.y, (130.1 * Math.PI) / 180)
  for (const side of [model, model.at(0, 0, Math.PI)]) {
    addBeam(side, site.up)
    addPosts(side, site.up)
    addBars(side, site.up)
  }
  addSquare(model, site.up)
  model.turned(
    [0, 0, site.up],
    SPIKE.map(([up, radius]) => [up, radius]),
    8,
    CREAM,
    { facets: true, from: Math.PI / 8 },
  )
  // The beams are far above everybody who rides below them, so only the posts can be hit.
  const [half, reach] = [POST.thick / 2, (POST.apart + POST.thick) / 2]
  return [-POST.right, POST.right].map((right) =>
    blockOf(
      model,
      [right - half, -reach, right + half, reach],
      site.up - LEDGE.below - LEDGE.thick,
      site.up + BEAM.inner[1],
    ),
  )
}

/** A shape on the surface of a slab, `sunk` metres deep. */
interface Inlay {
  readonly points: readonly Point[]
  readonly stuff: Stuff
  readonly sunk: number
}

interface Slab {
  /** Its outline, anticlockwise when seen from the front. */
  readonly points: readonly Point[]
  /** Metres from the front to the back, at a distance from the middle of the arch. */
  readonly deep: (right: number) => number
  /** A part of the front and of the back that lies deeper than the rest. */
  readonly panel?: readonly Point[]
  readonly inlays?: readonly Inlay[]
}

/** An upright piece that looks the same from both sides of the bridge. It may become thinner towards one end. */
function addSlab(model: Shaper, deck: number, { points, deep, panel, inlays = [] }: Slab): void {
  const rights = points.map(([right]) => right)
  const [left, right] = [Math.min(...rights), Math.max(...rights)]
  for (const side of [1, -1]) {
    const [from, to] = side > 0 ? [left, right] : [right, left]
    const wall = new Facade(model, [from, (deep(from) / 2) * side], [to, (deep(to) / 2) * side])
    const stretch = wall.length / (right - left)
    // Seen from the back, left and right are swapped, and so is the way around an outline.
    const drawn = (list: readonly Point[]): number[] =>
      (side > 0 ? list : [...list].reverse()).flatMap(([r, up]) => [
        Math.abs(r - from) * stretch,
        up + deck,
      ])
    wall.sheet([points, ...(panel ? [panel] : [])].map(drawn), CREAM, 0)
    if (panel) wall.edge(drawn(panel), -SUNKEN, 0, SHADE, true)
    for (const inlay of inlays) wall.sheet([drawn(inlay.points)], inlay.stuff, -inlay.sunk)
  }
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a
    const corner = ([r, up]: Point, side: number): Local => [r, (deep(r) / 2) * side, up + deck]
    model.face([corner(a, -1), corner(b, -1), corner(b, 1), corner(a, 1)], SHADE)
  })
}

function addBeam(model: Shaper, deck: number): void {
  const { tip, inner, outer, top } = BEAM
  const { point, from, to, foot } = PANEL
  const at = (share: number): Point => [from + (to - from) * share, foot]
  addSlab(model, deck, {
    points: [tip, inner, outer, top],
    deep: (right) => DEEP.tip + ((DEEP.foot - DEEP.tip) * (right - tip[0])) / (outer[0] - tip[0]),
    panel: [point, at(0), at(1)],
    inlays: STRIPES.map(([stuff, start, end]) => ({
      points: [point, at(start), at(end)],
      stuff,
      sunk: SUNKEN,
    })),
  })
}

function addSquare(model: Shaper, deck: number): void {
  const { up, half, lip, glass, deep } = SQUARE
  const around = (size: number): Point[] => [
    [size, up],
    [0, up + size],
    [-size, up],
    [0, up - size],
  ]
  addSlab(model, deck, {
    points: around(half),
    deep: () => deep,
    panel: around(lip),
    inlays: [
      { points: around(lip), stuff: CREAM, sunk: SUNKEN },
      { points: around(glass), stuff: PURPLE, sunk: SUNKEN - 0.03 },
    ],
  })
}

function addBars(model: Shaper, deck: number): void {
  const { starts, long, thick, deep } = BARS
  // Both along the edge of the square and away from it, everything runs at 45 degrees.
  const [out, aside] = [long * Math.SQRT1_2, (thick / 2) * Math.SQRT1_2]
  for (const share of starts) {
    const [right, up] = [SQUARE.half * share, SQUARE.up + SQUARE.half * (1 - share)]
    addSlab(model, deck, {
      points: [
        [right + aside, up - aside],
        [right + aside + out, up - aside + out],
        [right - aside + out, up + aside + out],
        [right - aside, up + aside],
      ],
      deep: () => deep,
    })
  }
}

function addPosts(model: Shaper, deck: number): void {
  const { right, thick, apart } = POST
  const { from, to, below, thick: high } = LEDGE
  const foot = deck - below
  for (const side of [-1, 1])
    model.box([right, (side * apart) / 2, foot], [thick, thick, BEAM.outer[1] + below], CREAM)
  model.box([(from + to) / 2, 0, foot - high], [to - from, DEEP.foot, high], CONCRETE, {
    floor: true,
  })
}
