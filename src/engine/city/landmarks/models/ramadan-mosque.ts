import { Facade } from '../kit/facade.ts'
import { addHall, block, longest, wallsFacing } from '../kit/hall.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addDrum,
  addFinial,
  addHoneycomb,
  archedOpening,
  DARK_ROOM,
} from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, smooth, tiles } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder, type Solid } from '../model.ts'

const BRICK = brick('#c2a274', 0.3)
const EDGE = brick('#dcc08a', 0.62)
const ROOF = smooth('#bfa983')
const SHADE = smooth('#a38a5f')
const STEPS = smooth('#c9c6bd')
const GREEN = tiles('curls', '#4fae86', 1.5)
const WRITTEN = tiles('border', '#27397c', 0.9)
const BLUE = tiles('flowers', '#2f4fa0', 1.1)
const TEAL = tiles('plain', '#2e9a90', 0.5)
const TURQUOISE = tiles('plain', '#3f9fb4', 1)
const LATTICE = tiles('net', '#9c7b45', 0.4)
const IRON = smooth('#35322f')
const LAWN = smooth('#98a063')
/** Metres. Read from the photo of 2023, where the wall is as high as the cars before it. */
const YARD = { high: 1.7, thick: 0.35, gate: 6.5, post: 0.8 } as const

/** Measured in the photo of 2023, with the 31.8 m of the front and the 20.3 m of the dome on the map as the scale. */
const UP = { wing: 10.2, side: 9.8, porch: 11.2, hall: 16.5, drum: 21, tip: 32.6 } as const
/** The hall behind, the porch and the low wing on the left. Left, back, right, front. */
const HALL = [-13.4, -19.6, 15.9, 14.5] as const
const PORCH = [-9.8, 14.4, 15.9, 19.6] as const
const WING = [-15.9, -13.9, -13.4, 14.5] as const
/** The middle of the porch with its three arches. */
const ARCHES = { from: -5.7, to: 9.7 } as const
const TOWER = { x: -11.4, y: 14.4, half: 2.2 } as const

/** The minaret has eight sides: [height, radius] of its pieces, from the square tower to the cap. */
const SHAFT = {
  foot: 18.3,
  first: 25.7,
  rail: 28.7,
  second: 33.8,
  rail2: 36.5,
  neck: 39.4,
  tip: 41.5,
} as const

/** جامع 17 رمضان: a turquoise dome and a blue minaret at ساحة الفردوس. */
export const buildRamadanMosque: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-1, 0], main)
  const plain = { wall: BRICK, edge: EDGE, roof: ROOF } as const
  const hall = addHall(model, block(...HALL), { ...plain, high: UP.hall })
  for (const wall of hall) addPairs(wall, 11.9)
  for (const wall of addHall(model, block(...WING), { ...plain, high: UP.wing }))
    if (wall.length > 10) addPairs(wall, 2.4)
  addPorch(model)
  addTower(model, model.into(near))
  const yard = addYard(model, model.localRing(site.walls?.[0] ?? []))

  const [dome] = site.rounds
  if (!dome) throw new Error('The dome of جامع 17 رمضان is not on the map')
  const place = model.local(dome.x, dome.y)
  addMainDome(model, place, dome.radius)
  return [
    blockOf(model, HALL, -0.5, UP.hall),
    blockOf(model, WING, -0.5, UP.wing),
    blockOf(model, PORCH, -0.5, UP.porch),
    roundOf(model, place, dome.radius, UP.hall, UP.tip),
    roundOf(model, [TOWER.x, TOWER.y], 2.6, -0.5, SHAFT.tip),
    ...yard,
  ]
}

/** The low wall around its site, as the map draws it. The gate lies in front of the three arches. */
function addYard(model: Shaper, line: readonly number[]): Solid[] {
  const { high, thick, gate, post } = YARD
  const middle = (ARCHES.from + ARCHES.to) / 2
  const solids: Solid[] = []
  const add = (from: readonly [number, number], to: readonly [number, number]): void => {
    const wall = new Facade(model, from, to)
    if (wall.length < 0.5) return
    wall.box(wall.length / 2, -0.3, -thick / 2, [wall.length, thick, high + 0.3], BRICK, true)
    wall.box(
      wall.length / 2,
      high,
      -thick / 2 - 0.06,
      [wall.length, thick + 0.12, 0.16],
      EDGE,
      true,
    )
    const [p, q, r, s] = [
      wall.place(0, 0, thick / 2),
      wall.place(wall.length, 0, thick / 2),
      wall.place(wall.length, 0, -thick / 2),
      wall.place(0, 0, -thick / 2),
    ]
    const ring = [p, q, r, s].flatMap(([right, front]) => [right, front])
    solids.push({ ring: model.worldRing(ring), foot: -0.5, top: high })
  }
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = line.slice(i, i + 4)
    const crosses = (ax - middle) * (bx - middle) < 0 && Math.max(ay, by) > PORCH[3]
    if (!crosses) {
      add([ax, ay], [bx, by])
      continue
    }
    const at = (right: number): readonly [number, number] => [
      right,
      ay + ((by - ay) * (right - ax)) / (bx - ax),
    ]
    const way = Math.sign(bx - ax)
    const [before, after] = [at(middle - (way * gate) / 2), at(middle + (way * gate) / 2)]
    add([ax, ay], before)
    add(after, [bx, by])
    for (const [x, y] of [before, after]) {
      model.box([x, y, -0.3], [post, post, high + 1.1], BRICK)
      model.box([x, y, high + 0.8], [post + 0.25, post + 0.25, 0.25], EDGE, { floor: true })
    }
    // Paving leads from the gate to the steps, between two lawns.
    const [start, end] = [PORCH[3] + 2.4, (before[1] + after[1]) / 2]
    model.box([middle, (start + end) / 2, -0.2], [gate, end - start, 0.27], STEPS)
    for (const side of [-1, 1]) {
      const [near, far] = [middle + side * (gate / 2 + 0.3), middle + side * 17]
      const edge = Math.min(at(near)[1], at(far)[1]) - 1.2
      model.plate([block(Math.min(near, far), start + 0.4, Math.max(near, far), edge)], 0.06, LAWN)
    }
  }
  return solids
}

/** Two slim windows side by side, again and again. */
function addPairs(wall: Facade, foot: number): void {
  const count = Math.floor(wall.length / 5.6)
  for (let i = 0; i < count; i++)
    for (const aside of [-0.62, 0.62]) {
      const shape: Arch = {
        ...{ middle: ((i + 0.5) / count) * wall.length + aside, width: 0.66 },
        ...{ foot, spring: foot + 1.5, top: foot + 2 },
      }
      wall.sheet([archedOpening(shape, 0, EDGE, null).shape], DARK_ROOM, 0.03)
      addArchFrame(wall, shape, 0.14, 0.07, EDGE)
    }
}

/** Three wide arches below green tiles, and a deep niche on each side of them. */
function addPorch(model: Shaper): void {
  const [l, b, r, f] = PORCH
  const sides = [block(l, b, ARCHES.from, f), block(ARCHES.to, b, r, f)]
  for (const ring of sides) {
    const walls = addHall(model, ring, {
      ...{ high: UP.side, wall: BRICK, edge: EDGE, roof: ROOF },
    })
    const wall = longest(wallsFacing(walls))
    const niche: Arch = { middle: wall.length / 2, width: 2.3, foot: 1.8, spring: 5.9, top: 7.3 }
    wall.sheet([archedOpening(niche, 0, EDGE, null).shape], SHADE, 0.03)
    addArchFrame(wall, niche, 0.5, 0.16, EDGE)
    const window: Arch = { middle: wall.length / 2, width: 0.85, foot: 2, spring: 5, top: 5.6 }
    wall.raised([archedOpening(window, 0, EDGE, null).shape], 0, 0.07, DARK_ROOM)
    wall.box(wall.length / 2, 2, 0.07, [0.85, 0.02, 3], LATTICE)
  }

  const front = new Facade(model, [ARCHES.from, f + 0.5], [ARCHES.to, f + 0.5])
  const { length } = front
  const pitch = length / 3
  const shapes = [0, 1, 2].map((i): Arch => ({
    ...{ middle: (i + 0.5) * pitch, width: 3.9, foot: 1.1, spring: 5.3, top: 7.5, steps: 9 },
  }))
  front.wall(
    rectangle(0, -0.4, length, UP.porch),
    shapes.map((shape) => archedOpening(shape, 3, EDGE, null)),
    BRICK,
  )
  // The tiles reach down between the arches, so their lower edge follows all three curves.
  const notches = shapes.flatMap((shape) => {
    const curve = arch({ ...shape, width: shape.width + 0.9, top: shape.top + 0.55, foot: 4.5 })
    const points = Array.from({ length: curve.length / 2 }, (_, i) => curve.slice(i * 2, i * 2 + 2))
    return [points[0] ?? [], ...points.slice(2).reverse(), points[1] ?? []].flat()
  })
  front.sheet(
    [[0.15, 4.5, ...notches, length - 0.15, 4.5, length - 0.15, 9.4, 0.15, 9.4]],
    GREEN,
    0.04,
  )
  front.raised([rectangle(0.15, 9.4, length - 0.15, 10.3)], 0, 0.08, WRITTEN)
  front.raised([rectangle(0, UP.porch - 0.5, length, UP.porch + 0.3)], -0.3, 0.25, EDGE)
  for (const shape of shapes) addArchFrame(front, shape, 0.4, 0.14, EDGE)
  for (const along of [0, length]) {
    const [p, q] = [front.place(along, 0, 0), front.place(along, 0, -5.6)]
    const ends = along ? [p, q] : [q, p]
    const [from = p, to = q] = ends
    new Facade(model, [from[0], from[1]], [to[0], to[1]]).wall(
      rectangle(0, -0.4, 5.6, UP.porch),
      [],
      BRICK,
    )
  }
  const room = [ARCHES.from, f + 0.5, ARCHES.to, f + 0.5, ARCHES.to, b, ARCHES.from, b]
  model.plate([room], UP.porch, ROOF)
  model.plate([room], 8.2, EDGE, true)
  model.plate([room], 1.1, STEPS)
  // The doors in the wall of the hall, seen through the arches.
  const back = new Facade(model, [ARCHES.from, f - 2.5], [ARCHES.to, f - 2.5])
  back.wall(
    rectangle(0, -0.4, length, 8.3),
    shapes.map((shape) =>
      archedOpening({ ...shape, width: 2.5, spring: 4.6, top: 6.1 }, 0.3, SHADE, DARK_ROOM),
    ),
    BRICK,
  )
  for (const { middle } of shapes) back.box(middle, 1.1, -0.28, [2.5, 0.05, 1.5], smooth('#6b4532'))
  for (let i = 0; i < 6; i++)
    model.box(
      [(ARCHES.from + ARCHES.to) / 2, f + 0.5 + (i + 0.5) * 0.34, -0.1],
      [length + 0.6, 0.34, 1.1 - i * 0.18],
      STEPS,
    )
}

/** A square tower of brick with a panel of flowers, and the minaret on top of it. */
function addTower(model: Shaper, near: Shaper): void {
  const { x, y, half } = TOWER
  const walls = addHall(model, block(x - half, y - half, x + half, y + half), {
    ...{ high: UP.hall + 0.3, wall: BRICK, edge: BLUE, roof: ROOF },
  })
  const [front] = wallsFacing(walls)
  if (front) {
    const middle = front.length / 2
    front.raised([rectangle(middle - 0.95, 2.6, middle + 0.95, 14.2)], 0, 0.07, WRITTEN)
    front.raised([rectangle(middle - 0.72, 2.85, middle + 0.72, 13.95)], 0, 0.1, BLUE)
    // White fields for the verses. What is written there can't be read in the photo.
    for (const up of [4.4, 7.1, 9.8, 12.3]) front.disc(middle, up, 0.5, 0, 0.12, smooth('#eceae0'))
  }
  const turned = { facets: true, from: Math.PI / 8 } as const
  const piece = (from: number, to: number, low: number, high: number, stuff: typeof BLUE): void => {
    model.turned(
      [x, y, from],
      [
        [0, low],
        [to - from, high],
        [to - from + 0.01, 0.1],
      ],
      8,
      stuff,
      turned,
    )
  }
  piece(UP.hall + 0.3, SHAFT.foot, 2.15, 2.05, BLUE)
  for (const [foot, comb, floor, rail, radius, out] of [
    [SHAFT.foot, SHAFT.first, 27.6, SHAFT.rail, 1.85, 2.65],
    [SHAFT.rail, SHAFT.second, 35.4, SHAFT.rail2, 1.72, 2.35],
  ] as const) {
    addNiches(model, foot, radius)
    piece(foot + 3, comb, radius, radius * 0.97, BLUE)
    addHoneycomb(
      near,
      [x, y, comb],
      { from: radius, to: out - 0.06, high: floor - comb, rows: 3, around: 16 },
      TEAL,
      WRITTEN,
    )
    model.turned(
      [x, y, comb],
      [
        [0, radius * 0.97],
        [floor - comb, out - 0.16],
      ],
      16,
      TEAL,
    )
    piece(floor, rail, out, out, BLUE)
  }
  piece(SHAFT.rail2, SHAFT.neck, 1.55, 1.5, BLUE)
  model.turned(
    [x, y, SHAFT.neck],
    [
      [0, 1.72],
      [0.3, 1.72],
      [1.2, 1.3],
      [1.8, 0.7],
      [SHAFT.tip - SHAFT.neck, 0.04],
    ],
    8,
    TEAL,
    turned,
  )
  addFinial(model, [x, y, SHAFT.tip - 0.05], 1.5, IRON)
}

/** The lowest part of a shaft: a pointed niche with turquoise tiles on every side. */
function addNiches(model: Shaper, foot: number, radius: number): void {
  addDrum(model, [TOWER.x, TOWER.y], radius * Math.cos(Math.PI / 8), 8, (side) => {
    const shape: Arch = {
      ...{ middle: side.length / 2, width: side.length * 0.62, foot: foot + 0.3 },
      ...{ spring: foot + 2, top: foot + 2.7 },
    }
    side.wall(
      rectangle(0, foot, side.length, foot + 3.02),
      [archedOpening(shape, 0.16, TEAL, TEAL)],
      BLUE,
    )
  })
}

/** Windows all around below the dome, and a band of writing between them. */
function addMainDome(model: Shaper, [x, y]: readonly [number, number], radius: number): void {
  const inner = radius - 0.5
  addDrum(model, [x, y], inner, 32, (side, i) => {
    const open = i % 4 !== 0
    const shape: Arch = {
      ...{ middle: side.length / 2, width: 0.95, foot: UP.hall + 0.7, spring: 19.1, top: 19.9 },
    }
    side.wall(
      rectangle(0, UP.hall - 0.1, side.length, UP.drum),
      open ? [archedOpening(shape, 0.25, TEAL, LATTICE)] : [],
      BLUE,
    )
    if (open) addArchFrame(side, shape, 0.16, 0.06, TEAL)
  })
  model.turned(
    [x, y, UP.drum - 0.9],
    [
      [0, inner],
      [0.35, radius],
      [1.3, radius],
    ],
    64,
    tiles('border', '#27397c', 1),
  )
  const foot = UP.drum + 0.38
  addDome(model, [x, y, foot], {
    ...{ radius, high: UP.tip - foot, stuff: tiles('vines', '#3f93b0', 1.55), motifs: 41 },
    ...{ sides: 64, belly: 1.06, shoulder: 0.6, finial: 0 },
  })
  model.turned(
    [x, y, UP.tip - 0.55],
    [
      [0, 1.1],
      [0.35, 0.55],
      [0.6, 0.02],
    ],
    24,
    TURQUOISE,
  )
  addFinial(model, [x, y, UP.tip], 1.9, IRON)
}
