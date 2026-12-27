/**
 * The ground of a promenade: setts from kerb to kerb, tram rails in the middle, and slabs from the kerbs to the shops.
 *
 * Like the lots, this is worked out once and read by the picture and by the motorcycle.
 */
import { GROUND_COLOURS, LAYERS } from '@/config/city.ts'
import { PROMENADE } from '@/config/promenade.ts'
import type { RoadPiece, Tile } from '@/shared/tile.ts'
import { roadLayer, surfaceHeight } from './ground.ts'
import { rgb, type Corner, type Detail, type MeshWriter } from './mesh-writer.ts'
import { beside, divided, ribbon, type RibbonStop } from './ribbon.ts'

/** Metres between two places where the pavement can open for a side street. */
const PIECE = 0.9
/** How far behind the kerb a side street is looked for. */
const LOOK = 0.9
const KERB = 0.18
const RAIL = { wide: 0.46, lift: 0.004 } as const
const UP: Corner = [0, 0, 1]

/** One piece of raised pavement without a side street in it. */
export interface PavementRun {
  /** 1 is left of the street and -1 is right of it. */
  readonly side: 1 | -1
  readonly stops: readonly RibbonStop[]
}

export interface Promenade {
  readonly road: RoadPiece
  /** Metres from the middle to a kerb. */
  readonly half: number
  readonly stops: readonly RibbonStop[]
  readonly pavements: readonly PavementRun[]
}

export const isPromenade = ({ kind }: RoadPiece): boolean => kind === 'promenade'

export function layOutPromenades({ roads, beyond }: Tile): Promenade[] {
  const joining = [...roads, ...beyond].filter(
    (r) => !isPromenade(r) && r.kind !== 'path' && r.level === 0,
  )
  return roads.filter(isPromenade).map((road): Promenade => {
    const half = road.width / 2
    const stops = divided(ribbon(road.points, null), PIECE)
    const isOpen = (stop: RibbonStop, side: number): boolean => {
      const [x, y] = beside(stop, side * (half + LOOK))
      return joining.some((other) => surfaceHeight(other, x, y, -0.15) !== null)
    }
    const pavements = ([1, -1] as const).flatMap((side) => {
      const runs: RibbonStop[][] = [[]]
      for (const stop of stops) {
        if (isOpen(stop, side)) runs.push([])
        else runs.at(-1)?.push(stop)
      }
      return runs.filter((run) => run.length > 1).map((run) => ({ side, stops: run }))
    })
    return { road, half, stops, pavements }
  })
}

/** The raised slabs beside a promenade, with a kerb towards the street and at both ends. */
export function addPromenadePavements(mesh: MeshWriter, promenades: readonly Promenade[]): void {
  const paint = rgb(GROUND_COLOURS.slabs)
  const stone = rgb(GROUND_COLOURS.kerbstone)
  const top = LAYERS.pavement
  for (const { half, pavements } of promenades)
    for (const { side, stops } of pavements) {
      const at = (stop: RibbonStop, away: number, up: number): Corner => [
        ...beside(stop, side * (half + away)),
        up,
      ]
      // Seen from above, corners run anticlockwise. On the right side of the street everything is mirrored.
      const quad = (
        [a, b, c, d]: readonly [Corner, Corner, Corner, Corner],
        normal: Corner,
        kerb: boolean,
        [p, q, r, s]: readonly [Detail, Detail, Detail, Detail],
      ): void => {
        const [colour, surface] = kerb ? ([stone, 'kerb'] as const) : ([paint, 'slabs'] as const)
        if (side === 1) mesh.quad([a, b, c, d], normal, colour, surface, [p, q, r, s])
        else mesh.quad([d, c, b, a], normal, colour, surface, [s, r, q, p])
      }
      stops.slice(1).forEach((to, i) => {
        const from = stops[i]
        if (!from) return
        const detail = (away: number, { along }: RibbonStop): Detail => [away, along, 0, 0]
        const length = Math.hypot(from.leftX, from.leftY) || 1
        const inwards: Corner = [(-side * from.leftX) / length, (-side * from.leftY) / length, 0]
        quad(
          [
            at(from, KERB, top),
            at(to, KERB, top),
            at(to, PROMENADE.reach, top),
            at(from, PROMENADE.reach, top),
          ],
          UP,
          false,
          [
            detail(KERB, from),
            detail(KERB, to),
            detail(PROMENADE.reach, to),
            detail(PROMENADE.reach, from),
          ],
        )
        const [start, end] = [detail(0, from), detail(0, to)]
        quad([at(from, 0, top), at(to, 0, top), at(to, KERB, top), at(from, KERB, top)], UP, true, [
          start,
          end,
          end,
          start,
        ])
        quad([at(from, 0, 0), at(to, 0, 0), at(to, 0, top), at(from, 0, top)], inwards, true, [
          start,
          end,
          end,
          start,
        ])
      })
      for (const [stop, forward] of [
        [stops[0], -1],
        [stops.at(-1), 1],
      ] as const) {
        if (!stop) continue
        const length = Math.hypot(stop.leftX, stop.leftY) || 1
        const out: Corner = [(stop.leftY / length) * forward, (-stop.leftX / length) * forward, 0]
        const near: readonly [Corner, Corner] = [at(stop, 0, 0), at(stop, 0, top)]
        const far: readonly [Corner, Corner] = [
          at(stop, PROMENADE.reach, 0),
          at(stop, PROMENADE.reach, top),
        ]
        const flat: Detail = [0, 0, 0, 0]
        const details = [flat, flat, flat, flat] as const
        if (side * forward === 1)
          mesh.quad([near[0], far[0], far[1], near[1]], out, stone, 'kerb', details)
        else mesh.quad([far[0], near[0], near[1], far[1]], out, stone, 'kerb', details)
      }
    }
}

/** Two rails in the street, each with the smooth stones beside it. */
export function addTracks(mesh: MeshWriter, tile: Tile): void {
  const steel = rgb(GROUND_COLOURS.rail)
  for (const track of tile.tracks) {
    const [x = 0, y = 0] = track
    const street = tile.roads.find((r) => isPromenade(r) && surfaceHeight(r, x, y, -1) !== null)
    if (!street) continue
    const up = roadLayer(street) + RAIL.lift
    const stops = ribbon(track, null)
    for (const middle of [PROMENADE.gauge / 2, -PROMENADE.gauge / 2]) {
      let last: [number, number] | null = null
      for (const stop of stops) {
        const pair = [RAIL.wide / 2, -RAIL.wide / 2].map((edge) =>
          mesh.corner([...beside(stop, middle + edge), up], UP, steel, 'rail', [
            edge,
            stop.along,
            0,
            0,
          ]),
        ) as [number, number]
        if (last) {
          mesh.triangle(last[0], last[1], pair[1])
          mesh.triangle(last[0], pair[1], pair[0])
        }
        last = pair
      }
    }
  }
}
