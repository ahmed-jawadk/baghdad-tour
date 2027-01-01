import { smooth } from '../stuff.ts'
import type { BridgeDesign, Deck } from './design.ts'
import { stationsOf, type Track } from './track.ts'

const ASPHALT = smooth('#57534f')
/** The outer face of a girder stands this far beside the slab, and hides its edge. */
const WEB = 0.06
const FLANGE = { inner: 0.45, lip: 0.14, thick: 0.13 } as const
/** The slab of the road. The tiles of the city draw it, and this hides the steel that lies inside of it. */
const SLAB = 1.25
const BELOW_PATH = 0.12

/** How far the steel reaches below the road. Between two piers it is a flat arch. */
export function depthAt(
  { girder: { middle, pier, end } }: BridgeDesign,
  { piers }: Deck,
  long: number,
  along: number,
): number {
  const [first = 0, last = long] = [piers[0], piers.at(-1)]
  // The last span is only half an arch: deep at the pier, and shallow where it lies on the bank.
  if (along < first) return end + (pier - end) * (along / first) ** 2.4
  if (along > last) return end + (pier - end) * ((long - along) / (long - last)) ** 2.4
  const next = piers.findIndex((place) => place >= along)
  const [a, b] = [piers[next - 1], piers[next]]
  if (a === undefined || b === undefined) return pier
  return middle + (pier - middle) * Math.abs((2 * (along - a)) / (b - a) - 1) ** 2
}

/** The steel below the road, seen from the river and from below. */
export function addGirders(track: Track, design: BridgeDesign, deck: Deck): void {
  const { steel, shade } = design.stuff
  const ends = [0, ...deck.piers, track.long]
  const stations = ends.slice(1).flatMap((end, i) => {
    const places = stationsOf(ends[i] ?? 0, end, 2.8)
    return i === 0 ? places : places.slice(1)
  })
  const depth = (along: number): number => depthAt(design, deck, track.long, along)

  for (const side of [-1, 1]) {
    const web = side * (deck.slab + WEB)
    const [out, back] = [web + side * FLANGE.lip, web - side * FLANGE.inner]
    track.band(
      stations,
      () => [web, -BELOW_PATH],
      (a) => [web, -depth(a)],
      [0, side, 0],
      steel,
    )
    track.band(
      stations,
      () => [back, -SLAB],
      (a) => [back, -depth(a)],
      [0, -side, 0],
      shade,
    )
    track.band(
      stations,
      (a) => [out, -depth(a)],
      (a) => [back, -depth(a)],
      [0, 0, -1],
      shade,
    )
    track.band(
      stations,
      (a) => [out, FLANGE.thick - depth(a)],
      (a) => [out, -depth(a)],
      [0, side, 0],
      shade,
    )
    track.band(
      stations,
      (a) => [web, FLANGE.thick - depth(a)],
      (a) => [out, FLANGE.thick - depth(a)],
      [0, 0, 1],
      shade,
    )
  }
  for (const share of design.girder.inner) {
    const middle = deck.slab * share
    for (const side of [-1, 1])
      track.band(
        stations,
        () => [middle + side * 0.2, -SLAB],
        (a) => [middle + side * 0.2, -depth(a)],
        [0, side, 0],
        shade,
      )
    track.band(
      stations,
      (a) => [middle - 0.2, -depth(a)],
      (a) => [middle + 0.2, -depth(a)],
      [0, 0, -1],
      shade,
    )
  }
  // A steel wall across the bridge on every pier keeps the girders upright.
  for (const pier of deck.piers)
    for (const way of [-1, 1]) {
      const [inside, low] = [deck.slab - FLANGE.inner, -depth(pier)]
      const place = pier + way * 0.25
      track.face(
        [
          track.place(place, -inside, -SLAB),
          track.place(place, inside, -SLAB),
          track.place(place, inside, low),
          track.place(place, -inside, low),
        ],
        [way, 0, 0],
        shade,
      )
    }
  addFarRoad(track, deck, stations)
}

/** From far away the streets of the city are not drawn. Without this, you would look through the bridge. */
export const addFarRoad = (track: Track, { road }: Deck, stations: readonly number[]): void =>
  track.band(
    stations,
    () => [-road, -0.2],
    () => [road, -0.2],
    [0, 0, 1],
    ASPHALT,
  )

/** The upright ribs on the outer girders, and the brackets that carry the footpaths. Only seen from close by. */
export function addRibs(track: Track, design: BridgeDesign, deck: Deck): void {
  const { shade } = design.stuff
  const [thick, deep] = [0.13, FLANGE.lip]
  for (const along of stationsOf(0, track.long, design.ribs).slice(1, -1)) {
    const low = -depthAt(design, deck, track.long, along) + FLANGE.thick
    ;([-1, 1] as const).forEach((side, i) => {
      const web = side * (deck.slab + WEB)
      const out = web + side * deep
      const [a, b] = [along - thick / 2, along + thick / 2]
      track.face(
        [
          track.place(a, out, -BELOW_PATH),
          track.place(b, out, -BELOW_PATH),
          track.place(b, out, low),
          track.place(a, out, low),
        ],
        [0, side, 0],
        shade,
      )
      const reach = side * (deck.slab + (design.paths[i] ?? 0) - 0.1)
      for (const [place, way] of [
        [a, -1],
        [b, 1],
      ] as const) {
        track.face(
          [
            track.place(place, web, -BELOW_PATH),
            track.place(place, out, -BELOW_PATH),
            track.place(place, out, low),
            track.place(place, web, low),
          ],
          [way, 0, 0],
          shade,
        )
        track.face(
          [
            track.place(place, out, -BELOW_PATH),
            track.place(place, reach, -BELOW_PATH),
            track.place(place, reach, -design.edge),
            track.place(place, out, -1.15),
          ],
          [way, 0, 0],
          shade,
        )
      }
    })
  }
}
