import { FACADE, SHANASHEEL, SIGN, WOOD_COLOURS } from '@/config/facade.ts'
import type { Building } from '@/shared/tile.ts'
import { rgb, type Corner, type MeshWriter } from '../mesh-writer.ts'
import { wallBetween, type Neighbours } from '../neighbours.ts'
import { pickFrom, shade, type WallFrame } from './wall-frame.ts'

/**
 * A shanasheel (شناشيل): a closed wooden balcony on the first floor. The family looks out through the lattice, and
 * nobody can look in. Returns the part of the wall that it covers, or null when there is no room.
 *
 * Above a shop it begins higher and has no brackets, so everybody can read the sign.
 */
export function addShanasheel(
  mesh: MeshWriter,
  frame: WallFrame,
  building: Building,
  neighbours: Neighbours,
  aboveShop: boolean,
  random: () => number,
): readonly [from: number, to: number] | null {
  const { wall } = frame
  const { narrowest, widest, below, height, free } = SHANASHEEL
  const bottom = aboveShop ? SIGN.bottom + SIGN.height + 0.12 : FACADE.floor - below
  if (wall.length < narrowest + 0.7 || building.height < bottom + height + 0.2) return null
  const width = Math.min(widest, wall.length - 0.7) * (0.72 + random() * 0.28)
  const start = 0.35 + random() * (wall.length - 0.7 - width)
  const isFree = (away: number): boolean =>
    [0, 0.5, 1].every((share) => {
      const [x, y] = frame.point(start + width * share, away)
      return !neighbours.occupied(x, y, building)
    })
  const out = [SHANASHEEL.out.street, SHANASHEEL.out.alley].find((away) => isFree(away + free))
  if (out === undefined) return null

  const wood = rgb(pickFrom(WOOD_COLOURS, random))
  const look = Math.min(0.999, random())
  const [a, b, c, d] = [
    frame.point(start, 0),
    frame.point(start, out),
    frame.point(start + width, out),
    frame.point(start + width, 0),
  ]
  for (const [from, to] of [
    [a, b],
    [b, c],
    [c, d],
  ] as const) {
    const face = wallBetween(...from, ...to)
    mesh.quad(
      [
        [...from, bottom],
        [...to, bottom],
        [...to, bottom + height],
        [...from, bottom + height],
      ],
      face.out,
      wood,
      'shanasheel',
      [
        [0, face.length, 0, look],
        [face.length, face.length, 0, look],
        [face.length, face.length, height, look],
        [0, face.length, height, look],
      ],
    )
  }
  const down: Corner = [0, 0, -1]
  mesh.quad(
    [
      [...d, bottom],
      [...c, bottom],
      [...b, bottom],
      [...a, bottom],
    ],
    down,
    shade(wood, 0.8),
    'beams',
    [
      [width, 0, 0, 0],
      [width, out, 0, 0],
      [0, out, 0, 0],
      [0, 0, 0, 0],
    ],
  )

  const middle = start + width / 2
  const grain = { finish: 'wood', picture: look } as const
  // Eaves with a slope for the rain, and a moulding at the lower edge.
  frame.add(
    middle,
    out / 2 + 0.12,
    bottom + height - 0.02,
    [width + 0.44, out + 0.26, 0.09],
    shade(wood, 0.86),
    { ...grain, lean: 0.14 },
  )
  frame.add(middle, out / 2, bottom - 0.09, [width + 0.1, out + 0.1, 0.12], shade(wood, 1.1), grain)
  const brackets = aboveShop ? 0 : Math.max(2, Math.round(width / 1.15) + 1)
  for (let i = 0; i < brackets; i++) {
    const along = start + 0.12 + ((width - 0.24) * i) / (brackets - 1)
    // Slanted from the wall below up to the outer edge.
    frame.addFine(along, out * 0.47, bottom - 0.54, [0.12, out * 0.94, 0.17], shade(wood, 0.9), {
      ...grain,
      lean: -0.56,
    })
  }
  return [start, start + width]
}
