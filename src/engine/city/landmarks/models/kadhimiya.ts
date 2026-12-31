import { distanceToLine } from '@/engine/world/geometry.ts'
import type { LandmarkSite } from '@/shared/landmarks.ts'
import { at, reversed, turn } from '@/shared/outline.ts'
import { Facade, facadesOf } from '../kit/facade.ts'
import { arch, rectangle, type Arch, type Outline } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addFinial,
  addHoneycomb,
  addParapet,
  addRibbed,
  addStages,
  archedOpening,
  DARK_ROOM,
  GOLD,
  standBefore,
} from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, dial, polished, smooth, stone, tiles, upright, woven } from '../kit/stuff.ts'
import {
  outlineOf,
  roundOf,
  standOn,
  withoutSpareCorners,
  type ModelBuilder,
  type Solid,
} from '../model.ts'

const BRICK = brick('#cfae72', 0.35)
const EDGE = brick('#dcc08a', 0.7)
const ROOF = smooth('#d6cfc0')
const GOLD_DARK = polished('#b9822a')
const BLUE = '#2b8f9c'
const FLOWERS = tiles('flowers', BLUE, 0.9)
/** Pale tiles with blue flowers, as on the gates and the walls below the porches. */
const PALE_FLOWERS = tiles('garden', '#a9c0b4', 0.85)
const BORDER = tiles('border', BLUE, 0.7)
const NAVY = tiles('plain', '#22357a', 1)
const GLAZED = tiles('diamonds', BLUE, 0.5)
const TURQUOISE = tiles('plain', '#35a7a8', 1)
const WOOD = smooth('#6a4022')
const WOVEN = woven('#d8bd86', 0.3)
const PLINTH = stone('#d9d3c6')
const MARBLE = smooth('#e4e0d6')
const COLUMN = smooth('#5a6158')
const CAPITAL = smooth('#cdb27a')

/**
 * The map gives 35 m for the minarets and 12 m for the gates. A photo from the west shows both, all domes and the wall,
 * and the known distances between the four minarets tell how far away each of them stands. So these follow from it.
 */
const UP = { court: 8.2, gate: 12, wall: 10.6 } as const
const DOME = { band: 14.9, foot: 16, tip: 23.6 } as const
const BLUE_DOME = { foot: 12.4, tip: 17 } as const
const MINARET = { comb: 21, balcony: 23.4, neck: 26.4, cap: 32.6, tip: 35 } as const
const TURRET = { neck: 13, cap: 15.4, tip: 16.6 } as const
/** The roof on columns around the shrine, and the higher part in the middle of each side. */
const PORCH = { under: 8.4, top: 9.6, high: 13, beam: 1.5, middle: 9.6 } as const

/** Where shapes stand in data/reference/landmarks.json. */
const [PORCH_SHAPE, COURT_SHAPE] = [4, 5]

interface Gate {
  /** World metres. */
  readonly at: readonly [x: number, y: number]
  readonly wide: number
  readonly high: number
  readonly out: number
}

const GATES: readonly Gate[] = [
  // باب القبلة and باب المراد. On the map they stand forward, and the whole piece of wall is the gate.
  { at: [-6531.5, 5751.3], wide: 12.5, high: UP.gate, out: 0 },
  { at: [-6457.5, 5828.4], wide: 16.4, high: UP.gate, out: 0 },
  // باب صاحب الزمان and a lower one beside it. Their places are read from the same photo from the west.
  { at: [-6593.7, 5829], wide: 13.2, high: UP.gate, out: 1 },
  { at: [-6593.7, 5851.8], wide: 5.6, high: 9.4, out: 0.7 },
  // On the map only: https://www.openstreetmap.org/way/1058585310
  { at: [-6460.9, 5924.3], wide: 7.9, high: 9.4, out: 0.7 },
]

/** The clock tower on the southern wall. Its place is read from two photos, one from the street and one from inside. */
const CLOCK = { x: -6499, y: 5756.7, half: 1.7 } as const

/** الكاظمية: two golden domes and four tall minarets. Seen from outside only. */
export const buildKadhimiya: ModelBuilder = (site, { main, near }) => {
  const shrine = outlineOf(site)
  // The street with the best view comes from the south, باب القبلة.
  const model = standOn(shrine, [0, -1], main)
  const fine = model.into(near)
  const parts = [0, 1, 2, 3].map((i) => outlineOf(site, i))
  for (const ring of parts) {
    const own = model.localRing(ring)
    model.plate([own], UP.wall - 0.2, ROOF)
    addWalls(model, fine, own, UP.wall)
  }
  const porch = outlineOf(site, PORCH_SHAPE)
  addPorch(model, model.localRing(porch), model.localRing(shrine))
  const court = addCourt(model, fine, site)
  const domes = site.rounds.filter((r) => !r.tower && r.radius > 4)
  for (const { x, y, radius } of domes) {
    const place = model.local(x, y)
    // The third dome belongs to the mosque in the north. It is blue.
    if (radius > 5.8) addBlueDome(model, place, radius)
    else addGoldenDome(model, place, radius)
  }
  const towers = site.rounds.filter((r) => r.tower)
  for (const { x, y, radius } of towers)
    if (radius > 1) addMinaret(model, fine, model.local(x, y))
    else addTurret(model, model.local(x, y))
  const clock = model.local(CLOCK.x, CLOCK.y)
  addClockTower(model.at(clock[0], clock[1]), fine.at(clock[0], clock[1]))
  return [
    ...parts.map((ring) => ({ ring, foot: -0.5, top: UP.wall })),
    { ring: porch, foot: -0.5, top: PORCH.top },
    ...court,
    ...domes.map(({ x, y, radius }) =>
      roundOf(model, model.local(x, y), radius, UP.wall, DOME.tip),
    ),
  ]
}

/** The frames around the niches are only drawn close to the camera. There are hundreds of them. */
function addWalls(model: Shaper, fine: Shaper, ring: Outline, top: number): void {
  const frames = facadesOf(fine, ring)
  facadesOf(model, ring).forEach((wall, i) => addWall(wall, frames[i] ?? wall, top))
}

/** The walls that look into the courtyards: two rows of pointed niches filled with tiles. */
function addWall(wall: Facade, frames: Facade, top: number): void {
  const { length } = wall
  wall.wall(rectangle(0, -0.4, length, top), [], BRICK)
  wall.raised([rectangle(0, top - 1.1, length, top - 0.4)], 0, 0.12, NAVY)
  addParapet(wall, top - 0.4, 0.6, BORDER)
  if (length < 3) return
  wall.raised([rectangle(0, -0.4, length, 1)], 0, 0.1, MARBLE)
  const bays = Math.max(1, Math.round(length / 4.4))
  const wide = length / bays
  const high = (top - 2.1) / 2
  for (let bay = 0; bay < bays; bay++) {
    const middle = (bay + 0.5) * wide
    for (const foot of [1, 1 + high]) {
      const shape: Arch = {
        ...{ steps: 4, middle, width: wide * 0.68, foot },
        ...{ spring: foot + high * 0.5, top: foot + high * 0.88 },
      }
      wall.sheet([arch(shape)], foot > 2 ? FLOWERS : PALE_FLOWERS, 0.04)
      addArchFrame(frames, shape, 0.2, 0.14, EDGE)
    }
  }
}

/** The wall around the courtyards, with its gates. Returns what the motorcycle can't pass. */
function addCourt(model: Shaper, fine: Shaper, site: LandmarkSite): Solid[] {
  const rings = site.shapes[COURT_SHAPE]
  const outside = rings?.[0]
  if (!rings || !outside) return []
  const all = rings.map((ring, i) => facing(model.localRing(withoutSpareCorners(ring)), i === 0))
  model.plate(all, UP.court - 0.2, ROOF)
  const solids: Solid[] = rings.map((ring) => ({ ring, foot: -0.5, top: UP.court }))
  for (const wall of facadesOf(model, all[0] ?? [])) {
    const own = GATES.flatMap((gate) => {
      const [along, away] = alongWall(wall, model.local(...gate.at))
      return away < 1.5 && along > 0 && along < wall.length ? [{ ...gate, along }] : []
    })
    const whole = own.find((gate) => gate.wide > wall.length - 1.5)
    if (!whole) addOuterWall(wall, own)
    for (const { along, wide, high, out } of own) {
      const width = whole ? wall.length : wide
      const from = whole ? 0 : along - wide / 2
      addGate(model, standBefore(model, wall, from, width, out), high, whole ? 1.3 : out - 0.1)
      if (whole) continue
      const [a, b] = [wall.place(from, 0, 0), wall.place(from + width, 0, 0)]
      const [c, d] = [wall.place(from + width, 0, out), wall.place(from, 0, out)]
      const ring = model.worldRing([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]])
      solids.push({ ring, foot: -0.5, top: high })
    }
  }
  for (const ring of all.slice(1)) {
    addWalls(model, fine, ring, UP.court)
    // Just above the footpaths of the map.
    model.plate([ring], 0.12, MARBLE)
  }
  return solids
}

/** How far along a wall a place is, and how far away from it. */
function alongWall(wall: Facade, [right, front]: readonly [number, number]): [number, number] {
  const [a, b] = [wall.place(0, 0, 0), wall.place(1, 0, 0)]
  const [wx, wy] = [b[0] - a[0], b[1] - a[1]]
  const [dx, dy] = [right - a[0], front - a[1]]
  return [dx * wx + dy * wy, Math.abs(dx * wy - dy * wx)]
}

/** Outer walls look outwards and the walls of a courtyard look into it. */
const facing = (ring: Outline, outer: boolean): Outline =>
  turn(ring) < 0 === outer ? ring : reversed(ring)

/** Yellow brick with one row of blind arches, and small blue panels along the top. */
function addOuterWall(wall: Facade, gates: readonly { along: number; wide: number }[]): void {
  const { length } = wall
  const top = UP.court
  wall.wall(rectangle(0, -0.4, length, top), [], BRICK)
  wall.raised([rectangle(0, -0.4, length, 0.9)], 0, 0.12, PLINTH)
  wall.raised([rectangle(0, top - 1.35, length, top - 1.2)], 0, 0.12, EDGE)
  addParapet(wall, top - 0.2, 0.35, EDGE, 0.16)
  const bays = Math.floor(length / 4.6)
  const wide = length / Math.max(1, bays)
  const free = (x: number, half: number): boolean =>
    gates.every((gate) => Math.abs(gate.along - x) > gate.wide / 2 + half)
  for (let bay = 0; bay < bays; bay++) {
    const middle = (bay + 0.5) * wide
    if (free(middle, wide / 2 - 0.5)) {
      const shape: Arch = { steps: 4, middle, width: 2.9, foot: 3.75, spring: 4.3, top: 5.95 }
      wall.raised([arch(shape)], 0, 0.03, WOVEN)
      addArchFrame(wall, shape, 0.16, 0.1, EDGE)
      wall.raised([rectangle(middle - 1.45, 2.85, middle + 1.45, 3.45)], 0, 0.06, NAVY)
      wall.raised(
        [rectangle(middle - 1.1, top - 1.05, middle + 1.1, top - 0.4)],
        0,
        0.06,
        TURQUOISE,
      )
    }
    const slot = bay * wide
    if (bay === 0 || !free(slot, 1)) continue
    const thin = { steps: 3, middle: slot, width: 0.5, foot: 3.75, spring: 5.4, top: 5.8 }
    wall.sheet([arch(thin)], FLOWERS, 0.04)
    for (const step of [-0.62, 0, 0.62])
      wall.sheet(
        [
          arch({
            ...{ steps: 3, middle: slot + step, width: 0.36 },
            ...{ foot: top - 1.05, spring: top - 0.62, top: top - 0.42 },
          }),
        ],
        NAVY,
        0.04,
      )
  }
}

/** A flat, broad frame of tiles around a pointed arch. The bands stay plain, because we copy no writing. */
function addGate(model: Shaper, gate: Facade, high: number, deep: number): void {
  const { length } = gate
  const middle = length / 2
  const width = Math.min(5.4, length * 0.5)
  const shape: Arch = { middle, width, foot: -0.3, spring: high * 0.42, top: high * 0.7 }
  const outline = rectangle(0, -0.4, length, high)
  gate.wall(outline, [archedOpening(shape, deep, FLOWERS, FLOWERS)], PALE_FLOWERS)
  addThickness(model, gate, high)
  addArchFrame(gate, shape, 0.34, 0.2, TURQUOISE)
  addArchFrame(gate, { ...shape, width: width + 0.68, top: shape.top + 0.42 }, 0.3, 0.08, BORDER)
  // In the arch: a door, a dark band, and a screen of carved wood above it.
  const back = 0.05 - deep
  gate.sheet([arch({ ...shape, width: width - 0.5, top: shape.top - 0.3 })], WOOD, back)
  gate.raised(
    [rectangle(middle - width / 2 + 0.1, high * 0.34, middle + width / 2 - 0.1, high * 0.41)],
    back,
    back + 0.12,
    NAVY,
  )
  gate.sheet([rectangle(middle - 1.1, 0, middle + 1.1, high * 0.28)], DARK_ROOM, back + 0.03)
  const edge = Math.min(1, length * 0.09)
  for (const x of [edge / 2, length - edge / 2])
    gate.raised(
      [rectangle(x - edge / 2, 0, x + edge / 2, high - edge)],
      0,
      0.16,
      upright(BLUE, x, edge),
    )
  gate.raised([rectangle(edge, high - edge - 0.9, length - edge, high - edge - 0.1)], 0, 0.1, NAVY)
  gate.raised([rectangle(0, high - edge, length, high - 0.3)], 0, 0.16, BORDER)
  gate.raised([rectangle(0, high - 0.35, length, high + 0.05)], -THICK, 0.28, TURQUOISE)
}

/** How far a gate reaches back above the roof of the wall. */
const THICK = 2.4

function addThickness(model: Shaper, gate: Facade, high: number): void {
  const { length } = gate
  gate.edge(rectangle(0, -0.4, length, high), -THICK, 0, TURQUOISE)
  const [left, right] = [gate.place(length, 0, -THICK), gate.place(0, 0, -THICK)]
  new Facade(model, [left[0], left[1]], [right[0], right[1]]).wall(
    rectangle(0, UP.court - 0.5, length, high),
    [],
    TURQUOISE,
  )
}

/** Around three sides of the shrine a flat roof stands on slender columns. In the middle of each side it is higher. */
function addPorch(model: Shaper, ring: Outline, shrine: Outline): void {
  const closed = [...shrine, at(shrine, 0), at(shrine, 1)]
  const away = (wall: Facade): number => {
    const [x, y] = wall.place(wall.length / 2, 0, 0)
    return distanceToLine(x, y, closed)
  }
  // Some of its edges touch the wall of the shrine. The columns stand along the others.
  const cut = facadesOf(model, ring).flatMap((side) => {
    const deep = away(side)
    const start = side.place(0, 0, 0)
    if (deep < 1 || side.length < 30) return [start[0], start[1]]
    const [low, high] = [side.length / 2 - PORCH.middle / 2, side.length / 2 + PORCH.middle / 2]
    addPorchMiddle(model, side, deep)
    return [
      start,
      side.place(low, 0, 0),
      side.place(low, 0, 0.05 - deep),
      side.place(high, 0, 0.05 - deep),
      side.place(high, 0, 0),
    ].flatMap(([right, front]) => [right, front])
  })
  const { under, top } = PORCH
  model.plate([cut], top, ROOF)
  model.plate([cut], under, MARBLE, true)
  for (const side of facadesOf(model, cut)) {
    if (away(side) < 0.8) continue
    side.sheet([rectangle(0, under, side.length, top)], PALE_FLOWERS, 0)
    side.raised([rectangle(0, top - 0.3, side.length, top + 0.05)], -0.3, 0.14, TURQUOISE)
    side.raised([rectangle(0, under, side.length, under + 0.25)], -0.3, 0.1, EDGE)
  }
  for (const side of facadesOf(model, ring)) {
    if (away(side) < 1 || side.length < 5) continue
    const long = side.length >= 30
    const count = Math.max(1, Math.round(side.length / 3.7))
    for (let i = 0; i <= count; i++) {
      const along = 0.6 + ((side.length - 1.2) * i) / count
      if (long && Math.abs(along - side.length / 2) < PORCH.middle / 2 + 1.6) continue
      const [right, front] = side.place(along, 0, -0.6)
      addColumn(model, right, front, under)
    }
  }
}

function addColumn(model: Shaper, right: number, front: number, top: number): void {
  model.box([right, front, 0], [0.66, 0.66, 0.7], MARBLE)
  model.turned(
    [right, front, 0.7],
    [
      [0, 0.26],
      [top - 1.6, 0.22],
    ],
    10,
    COLUMN,
  )
  model.box([right, front, top - 0.95], [0.5, 0.5, 0.95], CAPITAL, { top: [1.9, 1.9] })
}

/** The high middle of a porch, and behind it the golden niche with the way in. */
function addPorchMiddle(model: Shaper, side: Facade, deep: number): void {
  const [start, end] = [side.place(0, 0, 0), side.place(side.length, 0, 0)]
  const [right, front] = side.place(side.length / 2, 0, 0)
  const own = model.at(right, front, -Math.atan2(end[1] - start[1], end[0] - start[0]))
  const { middle, high, beam, under } = PORCH
  const half = middle / 2
  for (const x of [-half, half]) {
    own.box([x, -deep / 2, under], [0.5, deep, high - under], PALE_FLOWERS)
    addColumn(own, x, -0.6, under)
  }
  own.box([0, -0.35, high - beam], [middle + 0.5, 0.7, beam], FLOWERS, { floor: true })
  own.box([0, -deep / 2, high - 0.3], [middle + 0.7, deep + 0.3, 0.35], TURQUOISE, {
    ...{ lid: ROOF, floor: true },
  })
  const wall = new Facade(own, [-half, 1.3 - deep], [half, 1.3 - deep])
  const niche: Arch = { middle: half, width: 5.4, foot: 0, spring: 5.4, top: 9.2 }
  wall.wall(
    rectangle(0, -0.3, middle, high - 0.3),
    [archedOpening(niche, 0.9, GOLD, GOLD_DARK)],
    PALE_FLOWERS,
  )
  addArchFrame(wall, niche, 0.4, 0.12, BORDER)
  const door: Arch = { middle: half, width: 2.2, foot: 0, spring: 2.6, top: 3.7 }
  wall.sheet([arch(door)], DARK_ROOM, -0.86)
  addArchFrame(wall, { ...door, width: 2.4, top: 3.9 }, 0.3, -0.78, GOLD)
}

function addGoldenDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const { wall } = UP
  const { band, foot, tip } = DOME
  const ring = (up: number, high: number, out: number, stuff: typeof GOLD): void =>
    model.turned(
      [right, front, up],
      [
        [0, radius],
        [0.001, radius + out],
        [high, radius + out],
        [high + 0.001, radius],
      ],
      36,
      stuff,
    )
  ring(wall - 0.2, 0.5, 0.35, MARBLE)
  model.turned(
    [right, front, wall],
    [
      [0, radius],
      [band - wall, radius],
    ],
    36,
    GOLD,
  )
  // A dark blue band between two thin turquoise lines. On the real dome it carries writing.
  ring(band, 0.14, 0.1, TURQUOISE)
  ring(band + 0.14, foot - band - 0.28, 0.06, NAVY)
  ring(foot - 0.14, 0.14, 0.1, TURQUOISE)
  addDome(model, [right, front, foot], {
    ...{ radius: radius + 0.1, high: tip - foot, stuff: GOLD, sides: 44 },
    ...{ belly: 1.2, shoulder: 0.5, finial: 4 },
  })
}

function addBlueDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const { wall } = UP
  const { foot, tip } = BLUE_DOME
  model.turned(
    [right, front, wall - 0.2],
    [
      [0, radius],
      [foot - wall + 0.2, radius],
    ],
    36,
    PALE_FLOWERS,
  )
  addDome(model, [right, front, foot], {
    ...{ radius: radius + 0.08, high: tip - foot, stuff: tiles('plain', '#2fa3a6', 1.4) },
    ...{ sides: 44, belly: 1, shoulder: 0.6, finial: 1.8 },
  })
}

/** Tiles up to the balcony, and gold from there to the top. */
function addMinaret(model: Shaper, near: Shaper, [right, front]: readonly [number, number]): void {
  const { comb, balcony, neck, cap, tip } = MINARET
  const end = addStages(
    model,
    [right, front, UP.wall - 1],
    [
      { high: comb - UP.wall - 1.4, foot: 1.98, head: 1.76, stuff: GLAZED },
      { high: 1.5, foot: 1.82, stuff: PALE_FLOWERS },
      { high: 0.9, foot: 1.86, stuff: NAVY },
    ],
    22,
  )
  addHoneycomb(
    near,
    [right, front, end],
    { from: 1.8, to: 2.65, high: balcony - comb, rows: 4, around: 16 },
    TURQUOISE,
    NAVY,
  )
  model.turned(
    [right, front, end],
    [
      [0, 1.75],
      [balcony - comb, 2.5],
    ],
    20,
    TURQUOISE,
  )
  // The gallery: a golden parapet, dark openings between thin posts, and a small roof.
  addStages(
    model,
    [right, front, balcony],
    [
      { high: 1.2, foot: 2.72, stuff: GOLD },
      { high: neck - balcony - 1.5, foot: 1.7, stuff: DARK_ROOM },
      { high: 0.3, foot: 2.9, stuff: GOLD_DARK },
    ],
    22,
  )
  for (let post = 0; post < 12; post++) {
    const angle = (post / 12) * Math.PI * 2
    const [x, y] = [right + Math.cos(angle) * 2.6, front + Math.sin(angle) * 2.6]
    near.rod([x, y, balcony + 1.2], [x, y, neck - 0.3], 0.07, GOLD, 5)
  }
  addStages(
    model,
    [right, front, neck],
    [
      { high: cap - neck - 0.4, foot: 1.4, head: 1.34, stuff: GOLD },
      { high: 0.4, foot: 1.5, stuff: GOLD_DARK },
    ],
    22,
  )
  addRibbed(model, [right, front, cap], capRings(1.4, tip - cap), {
    ...{ ribs: 20, deep: 0.12, stuff: GOLD },
  })
  addFinial(model, [right, front, tip - 0.05], 2.4)
}

/** A cap like a turban: a little wider than what it stands on, round, and pointed at the top. */
const capRings = (radius: number, high: number): [height: number, radius: number][] =>
  (
    [
      [0, 1],
      [0.14, 1.16],
      [0.36, 1.2],
      [0.58, 0.98],
      [0.8, 0.56],
      [0.95, 0.16],
      [1, 0.04],
    ] as const
  ).map(([up, wide]) => [up * high, wide * radius])

/** The four small golden towers on the roof around the domes. */
function addTurret(model: Shaper, [right, front]: readonly [number, number]): void {
  const { neck, cap, tip } = TURRET
  addStages(
    model,
    [right, front, UP.wall - 0.2],
    [
      { high: neck - UP.wall - 0.1, foot: 0.62, stuff: GOLD },
      { high: 0.3, foot: 0.9, stuff: GOLD_DARK },
      { high: cap - neck, foot: 0.5, stuff: GOLD },
    ],
    12,
  )
  addRibbed(model, [right, front, cap], capRings(0.52, tip - cap), {
    ...{ ribs: 12, deep: 0.12, stuff: GOLD, steps: 3 },
  })
  addFinial(model, [right, front, tip - 0.05], 0.9)
}

/** Two square floors of tiles, each below a balcony, with four clocks, and a small golden dome on top. */
function addClockTower(model: Shaper, near: Shaper): void {
  const { half } = CLOCK
  const floors = [
    { foot: UP.court - 0.4, top: 12.8, half },
    { foot: 14.2, top: 18, half: half * 0.94 },
  ]
  floors.forEach((floor, level) => {
    const { foot, top } = floor
    for (let side = 0; side < 4; side++) {
      const own = model.at(0, 0, (side * Math.PI) / 2)
      const wall = new Facade(own, [-floor.half, floor.half], [floor.half, floor.half])
      const middle = floor.half
      wall.wall(rectangle(0, foot, floor.half * 2, top), [], PALE_FLOWERS)
      const shape: Arch = {
        middle,
        width: floor.half * 1.25,
        foot: foot + 0.5,
        spring: top - 1.7,
        top: top - 0.8,
      }
      wall.sheet([arch(shape)], FLOWERS, 0.03)
      addArchFrame(wall, shape, 0.14, 0.08, TURQUOISE)
      wall.raised([rectangle(0, top - 0.6, floor.half * 2, top)], 0, 0.06, NAVY)
      if (level === 0) continue
      wall.disc(middle, foot + 1.75, 0.82, 0, 0.12, GOLD)
      wall.disc(middle, foot + 1.75, 0.7, 0, 0.16, dial(middle, foot + 1.75, 0.7))
    }
    // The balcony grows wider in three steps.
    for (const [i, extra] of [0.25, 0.5, 0.75].entries())
      model.box(
        [0, 0, top + i * 0.38],
        [(floor.half + extra) * 2, (floor.half + extra) * 2, 0.38],
        i % 2 ? TURQUOISE : PALE_FLOWERS,
        { floor: true, lid: MARBLE },
      )
    const reach = floor.half + 0.68
    for (let side = 0; side < 4; side++) {
      const own = near.at(0, 0, (side * Math.PI) / 2)
      for (const up of [top + 1.5, top + 2])
        own.rod([-reach, reach, up], [reach, reach, up], 0.04, GOLD_DARK, 4)
      for (let post = 0; post < 6; post++) {
        const x = -reach + (post / 6) * reach * 2
        own.rod([x, reach, top + 1.14], [x, reach, top + 2], 0.03, GOLD_DARK, 4)
      }
    }
  })
  addStages(
    model,
    [0, 0, 19.1],
    [
      { high: 1.9, foot: 1.05, stuff: PALE_FLOWERS },
      { high: 0.25, foot: 1.2, stuff: TURQUOISE },
    ],
    16,
  )
  addRibbed(model, [0, 0, 21.2], capRings(1.08, 1.9), { ribs: 16, deep: 0.1, stuff: GOLD })
  addFinial(model, [0, 0, 23.05], 1.5)
}
