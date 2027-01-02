import { at as pointOf } from '@/shared/outline.ts'
import { Facade } from '../kit/facade.ts'
import { addHall, block, mirrored, wallsFacing } from '../kit/hall.ts'
import { addMinaret, type Minaret } from '../kit/minaret.ts'
import {
  BRICK,
  CAP,
  EDGE,
  FLOWERS,
  GLAZED,
  IRON,
  NAVY,
  PLASTER,
  ROOF,
  TURQUOISE,
} from '../kit/old-brick.ts'
import { arch, domeRings, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addFinial, archedOpening, DARK_GLASS } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, carved, smooth, tiles } from '../kit/stuff.ts'
import { outlineOf, roundOf, standOn, type ModelBuilder, type Solid } from '../model.ts'

const WALL = brick('#d0ad62', 0.45)
const WALL_EDGE = brick('#d9bd7a', 0.7)
const CARVED = carved('#a07c4c', 0.5)
const METAL = smooth('#125d6e')
const SEAM = smooth('#0c3f4b')
const BLUE = tiles('garden', '#4f8fb8', 0.5)
const NET = tiles('net', '#cfc8ae', 0.95)

/** Measured in the photo of 2020. The large dome on the map gives the scale. */
const UP = { street: 3.6, gate: 6.6, hall: 9, tip: 13.7 } as const
/**
 * The prayer hall, in world metres. The map draws the hall and its forecourt in one outline. Its western wall follows
 * from the photo and from the small domes, all other corners are on the map.
 */
const HALL: readonly number[] = [
  ...[-2218, 1967.01, -2224.4, 1949.2, -2212.88, 1942.23, -2208.72, 1941.01],
  ...[-2203.65, 1939.53, -2196.39, 1959.88],
]
/** World metres. Not on the map. It stands on the corner of the hall, above the forecourt. */
const PLACE = { x: -2217.5, y: 1965.5 } as const
const MINARET: Minaret = {
  ...{ foot: 8.9, galleries: [{ comb: 16, floor: 17.9, rail: 18.9, radius: 1.75 }] },
  ...{ radii: [1.22, 1], neck: 20.8, cap: 21.3, tip: 22.4, band: 0.8 },
  stuff: {
    ...{ shaft: tiles('lozenges', '#4d4a42', 0.9), band: NAVY, comb: tiles('plain', '#6f9a7a', 1) },
    ...{ shade: GLAZED, rail: tiles('flowers', '#3a5fa0', 0.8) },
    ...{ collar: NAVY, cap: CAP, finial: IRON },
  },
}
/** Metres from the northern corner of the street wall. */
const GATE = { from: 3.9, wide: 5.9, out: 0.5, deep: 1.5 } as const

/** جامع المرادية: a gate with toothed edge on شارع الرشيد, and behind it the hall with its low dome. */
export const buildMuradiya: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-0.96, 0.28], main)
  const hall = model.localRing(HALL)
  const walls = addHall(model, hall, { high: UP.hall, wall: BRICK, edge: EDGE, roof: ROOF })
  for (const wall of walls) addHallWall(wall)

  const [large, ...small] = site.rounds.map((r) => ({ ...r, at: model.local(r.x, r.y) }))
  if (!large) throw new Error('The dome of المرادية is not on the map')
  addLowDome(model, large.at, large.radius)
  for (const { at, radius } of small)
    model.turned([...at, UP.hall - 0.05], domeRings(radius, radius * 0.72), 20, PLASTER)
  const minaret = model.local(PLACE.x, PLACE.y)
  addMinaret(model, model.into(near), minaret, MINARET)
  return [
    { ring: HALL, foot: -0.5, top: UP.hall },
    roundOf(model, large.at, large.radius * 0.85, UP.hall, UP.tip),
    roundOf(model, minaret, 1.25, UP.hall, MINARET.tip),
    ...addStreetWall(model, model.localRing(ring), hall),
  ]
}

/** Flat pointed arches with a low window in each, and a long blue strip of tiles below the roof. */
function addHallWall(wall: Facade): void {
  const count = wall.length < 4 ? 0 : Math.round(wall.length / 4)
  for (let i = 0; i < count; i++) {
    const middle = ((i + 0.5) / count) * wall.length
    addArchFrame(
      wall,
      { middle, width: 2.9, foot: 0.4, spring: 4.6, top: 6.4 },
      ...([0.16, 0.1, EDGE] as const),
    )
    wall.sheet([arch({ middle, width: 1.4, foot: 3, spring: 4.6, top: 5.3 })], DARK_GLASS, 0.03)
  }
  wall.raised([rectangle(0.3, 7.7, wall.length - 0.3, 8.25)], 0, 0.07, BLUE)
  wall.raised([rectangle(0, 7.1, wall.length, 7.25)], 0, 0.08, EDGE)
}

/** So flat that it is almost a shell: pale tiles with a net of lozenges. */
function addLowDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  model.turned(
    [right, front, UP.hall - 0.05],
    [
      [0, radius + 0.12],
      [0.5, radius + 0.12],
      [0.51, radius - 0.3],
    ],
    48,
    CARVED,
  )
  model.turned(
    [right, front, UP.hall + 0.45],
    domeRings(radius, UP.tip - UP.hall - 0.45, { belly: 0.96, shoulder: 0.6, steps: 14 }),
    52,
    NET,
    { motifs: 34 * 0.95 },
  )
  addFinial(model, [right, front, UP.tip - 0.05], 1.2, IRON)
}

/** The wall of yellow brick around the forecourt. Where the outline meets the hall, there is none. */
function addStreetWall(model: Shaper, own: readonly number[], hall: readonly number[]): Solid[] {
  const [hallRight, hallFront] = [pointOf(hall, 0), pointOf(hall, 1)]
  const solids: Solid[] = []
  const count = own.length / 2
  const corners = Array.from({ length: count }, (_, i): readonly [number, number] => [
    pointOf(own, i * 2),
    pointOf(own, i * 2 + 1),
  ])
  const first = corners.findIndex(([r, f]) => Math.hypot(r - hallRight, f - hallFront) < 0.5)
  if (first < 0) throw new Error('The hall of المرادية no longer fits its outline')
  // Anticlockwise from the corner of the hall: around the forecourt, until the wall reaches the hall again.
  for (let k = 0; k < count; k++) {
    const [from, to] = [corners[(first + k) % count], corners[(first + k + 1) % count]]
    if (!from || !to) break
    const meets = crossing(from, to, hall)
    const wall = new Facade(model, from, meets ?? to)
    const gated = wall.length > 20 && wallsFacing([wall]).length > 0
    solids.push(...addWallPiece(model, wall, gated))
    if (meets) break
  }
  return solids
}

/** Where a piece of wall runs into the western wall of the hall. */
function crossing(
  [ax, ay]: readonly [number, number],
  [bx, by]: readonly [number, number],
  hall: readonly number[],
): readonly [number, number] | null {
  const [x, y] = [pointOf(hall, 2), pointOf(hall, 3)]
  const [dx, dy] = [bx - ax, by - ay]
  const along = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)
  const away = Math.hypot(ax + dx * along - x, ay + dy * along - y)
  return along > 0.05 && along < 0.95 && away < 0.6 ? [x, y] : null
}

function addWallPiece(model: Shaper, wall: Facade, gated: boolean): Solid[] {
  const thick = 0.35
  const { from, wide, deep } = GATE
  const pieces = gated
    ? ([
        [0, from],
        [from + wide, wall.length],
      ] as const)
    : ([[0, wall.length]] as const)
  const back = wall.behind(thick)
  const solids = pieces.map(([start, end]): Solid => {
    const shape = rectangle(start, -0.4, end, UP.street)
    wall.sheet([shape], WALL, 0)
    back.sheet([mirrored(shape, wall.length)], WALL, 0)
    wall.raised(
      [rectangle(start, UP.street - 0.15, end, UP.street + 0.05)],
      -thick - 0.06,
      0.08,
      WALL_EDGE,
    )
    wall.raised([rectangle(start, -0.4, end, 0.45)], 0, 0.1, WALL_EDGE)
    const bays = Math.max(1, Math.round((end - start) / 3.1))
    for (let i = 0; i < bays; i++) {
      const middle = start + ((i + 0.5) / bays) * (end - start)
      if (end - start < 2.6) break
      addArchFrame(
        wall,
        { middle, width: 1.7, foot: 0.45, spring: 2.5, top: 3.2, style: 'round' },
        ...([0.14, 0.07, WALL_EDGE] as const),
      )
      const edge = start + (i / bays) * (end - start)
      wall.raised([rectangle(edge + 0.06, 0.5, edge + 0.52, 3.35)], 0, 0.06, BLUE)
    }
    const [a, b, c, d] = [
      wall.place(start, 0, 0),
      wall.place(end, 0, 0),
      wall.place(end, 0, -thick),
      wall.place(start, 0, -thick),
    ]
    const own = [a, b, c, d].flatMap(([right, front]) => [right, front])
    return { ring: model.worldRing(own), foot: -0.5, top: UP.street }
  })
  if (!gated) return solids
  const [a, b] = [wall.place(from, 0, GATE.out), wall.place(from + wide, 0, GATE.out)]
  const ring = block(a[0], a[1] - deep, b[0], a[1])
  addGate(model, ring)
  return [...solids, { ring: model.worldRing(ring), foot: -0.5, top: UP.gate }]
}

const gateArch = (wall: Facade): Arch => ({
  ...{ middle: wall.length / 2, width: 3.3, foot: -0.3, spring: 3, top: 5.1 },
})

/** Brown carved brick, a closed door of turquoise metal, and a broad cornice with small teeth. */
function addGate(model: Shaper, ring: readonly number[]): void {
  const walls = addHall(model, ring, {
    ...{ high: UP.gate, wall: CARVED, edge: EDGE, roof: ROOF },
    openings: (wall) => (wall.length > 5 ? [archedOpening(gateArch(wall), 0.45, EDGE, METAL)] : []),
  })
  for (const wall of walls) {
    wall.raised([rectangle(-0.3, UP.gate - 0.3, wall.length + 0.3, UP.gate)], -0.4, 0.35, EDGE)
    wall.raised(
      [rectangle(-0.15, UP.gate - 0.5, wall.length + 0.15, UP.gate - 0.3)],
      0,
      0.18,
      CARVED,
    )
    const teeth = Math.round(wall.length / 0.42)
    for (let i = 0; i < teeth; i++) {
      const middle = ((i + 0.5) / teeth) * wall.length
      wall.box(middle, UP.gate, 0.05, [0.26, 0.24, 0.26], EDGE, true)
    }
  }
  const [face] = wallsFacing(walls)
  if (!face) return
  const { middle } = gateArch(face)
  addArchFrame(face, gateArch(face), 0.2, 0.08, EDGE)
  face.raised([rectangle(0.55, 5.45, face.length - 0.55, 6)], 0, 0.08, NAVY)
  for (const edge of [0.55, 1.55, face.length - 1.65, face.length - 0.65])
    face.raised([rectangle(edge, 5.45, edge + 0.1, 6)], 0, 0.1, tiles('plain', TURQUOISE, 1))
  for (const side of [-1.2, 1.2]) {
    face.disc(middle + side * 1.02, 4.95, 0.34, 0, 0.1, FLOWERS)
  }
  // The seam between the two wings of the door, and the bar where its arch begins.
  face.raised([rectangle(middle - 0.03, -0.3, middle + 0.03, 3)], -0.45, -0.41, SEAM)
  face.raised([rectangle(middle - 1.65, 2.95, middle + 1.65, 3.05)], -0.45, -0.38, METAL)
}
