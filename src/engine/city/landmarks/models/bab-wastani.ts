import { at } from '@/shared/outline.ts'
import { Facade, facadesOf } from '../kit/facade.ts'
import { addGraves } from '../kit/graves.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addDrum, addStages, archedOpening, DARK_ROOM } from '../kit/parts.ts'
import { addLowWall, addSlits, addTeeth, slit } from '../kit/rampart.ts'
import { Shaper } from '../kit/shaper.ts'
import { brick, carved, smooth } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, type ModelBuilder, type Solid } from '../model.ts'

const BRICK = brick('#c1a37d', 0.35)
const OLD = brick('#b09370', 0.2)
const EDGE = brick('#d0b088', 0.6)
const STARS = carved('#c9a87c', 0.62)
const PAVING = smooth('#b8a184')
const ROOF = smooth('#bb9f78')

/** The round tower, fitted to its outline on the map, in world metres. Heights are read from the photos. */
const TOWER = { x: -416.9, y: 2669.2, radius: 8.85, top: 13.6, roof: 12.7 } as const
/** The bridges over the old ditch lie above the ground around them. The ditch itself is not dug in our flat city. */
const DECK = 3.2
/** The walls on both sides of a bridge. */
const SIDE = { thick: 0.95, top: 8.6, bay: 3.15 } as const
/** The blocks at the outer end of these walls. */
const PIER = { deep: 2.3, top: 6.8 } as const
/** The old city wall beside the gate. Only its part to the north-west is rebuilt to its full height. */
const WALL = {
  ...{ thick: 1.9, top: 7.7, low: 3.4, bay: 4.1, longest: 15 },
  /** Soldiers once walked behind the parapet, above the niches. */
  ...{ walk: 6.35, parapet: 0.55 },
} as const
const STEP = { high: 0.2, deep: 0.3 } as const

/** الباب الوسطاني: one fat round tower with two gates, and from each of them a bridge between high walls. */
export const buildBabWastani: ModelBuilder = (site, { main, near }) => {
  const arms = armsOf(outlineOf(site)).map((arm) => ({
    ...arm,
    model: new Shaper(main, arm.x, arm.y, arm.turn),
  }))
  const tower = new Shaper(main, TOWER.x, TOWER.y, 0)
  const solids: Solid[] = [
    roundOf(tower, [0, 0], TOWER.radius, -0.5, TOWER.top),
    ...arms.flatMap(({ model, wide }) => addArm(model, model.into(near), wide)),
  ]
  addTower(tower, tower.into(near), (x, y, margin) =>
    arms.some(({ model, wide }) => {
      const [right, front] = model.local(x, y)
      const [, middle] = model.local(TOWER.x, TOWER.y)
      return Math.abs(right) < gateWidth(wide) / 2 + margin && front > middle
    }),
  )
  for (const [i, piece] of longPieces(site.walls?.[0] ?? []).entries())
    // The line begins far in the north-west. Its last piece, behind the gate, is a low ruin.
    solids.push(...(i < 2 ? addCityWall(piece, { main, near }, i === 1) : addRuin(tower, piece)))
  return solids
}

interface Arm {
  /** The middle of its outer end, in world metres, and the direction of its right-hand side. */
  readonly x: number
  readonly y: number
  readonly turn: number
  readonly wide: number
}

/** The two bridges end with the only walls of the outline that are far away from the tower. */
function armsOf(ring: readonly number[]): Arm[] {
  const far = (i: number): boolean =>
    Math.hypot(at(ring, i) - TOWER.x, at(ring, i + 1) - TOWER.y) > TOWER.radius * 1.9
  return Array.from({ length: ring.length / 2 }, (_, i) => i * 2)
    .filter((i) => far(i) && far(i + 2))
    .map((i) => {
      const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
      return {
        ...{ x: (ax + bx) / 2, y: (ay + by) / 2 },
        ...{ turn: Math.atan2(by - ay, bx - ax), wide: Math.hypot(bx - ax, by - ay) },
      }
    })
}

/** A gate is wider than the bridge in front of it. */
const gateWidth = (wide: number): number => wide + 2.1

function addTower(
  model: Shaper,
  near: Shaper,
  behindGate: (x: number, y: number, margin: number) => boolean,
): void {
  const { radius, top, roof } = TOWER
  const sides = 48
  for (let side = 0; side < sides; side++) {
    const [from, sweep] = [(side / sides) * Math.PI * 2, (Math.PI * 2) / sides]
    const middle = from + sweep / 2
    const [x, y] = model.world([Math.cos(middle) * radius, -Math.sin(middle) * radius, 0])
    // Inside a gate there is no wall. Otherwise nobody could look into it.
    if (behindGate(x, y, -0.7)) continue
    for (const [foot, head, out, stuff] of [
      [-0.4, 4.2, 0.08, OLD],
      [4.2, top, 0, BRICK],
    ] as const)
      model.turned(
        [0, 0, foot],
        [
          [0, radius + out],
          [head - foot, radius + out],
        ],
        1,
        stuff,
        { from, sweep },
      )
  }
  // Its flat roof, a little lower than the teeth.
  model.turned(
    [0, 0, roof],
    [
      [0, radius],
      [0.001, 0.01],
    ],
    32,
    ROOF,
  )
  const isFree = ([right, front]: readonly number[]): boolean => {
    const [x, y] = model.world([right ?? 0, front ?? 0, 0])
    return !behindGate(x, y, 0.4)
  }
  const fine: Facade[] = []
  addDrum(near, [0, 0], radius, 32, (side) => fine.push(side))
  addDrum(model, [0, 0], radius, 32, (side, i) => {
    const close = fine[i]
    if (!close || !isFree(side.place(side.length / 2, 0, 0))) return
    addTeeth(side, close, top, BRICK, EDGE)
    side.raised([rectangle(0, top - 0.2, side.length, top)], -0.6, 0.06, EDGE)
    if (i % 2 === 0) slit(close, side.length / 2, 10.9, 0.05, [0.2, 0.75])
    if (i % 3 === 0) slit(close, side.length / 2, 5.4, 0.08, [0.22, 0.8])
    // What is left of the band of writing that once ran around the tower. A pattern takes its place.
    if (i >= 1 && i <= 4)
      close.raised([rectangle(0, 12.1, side.length, 12.95)], 0, 0.07, carved('#c09d70', 0.5))
  })
}

/** One gate of the tower and the bridge in front of it. The middle of its outer end is the middle of the model. */
function addArm(model: Shaper, near: Shaper, wide: number): readonly Solid[] {
  const [, middle] = model.local(TOWER.x, TOWER.y)
  const back = middle + TOWER.radius + 0.5
  const half = wide / 2
  const inner = half - SIDE.thick
  addGateFront(model, near, back, gateWidth(wide), wide)
  const gate = gateWidth(wide) / 2
  model.plate([[-inner, 0, inner, 0, inner, back, -inner, back]], DECK, PAVING)
  for (const side of [1, -1]) addSideWall(model, near, { side, half, back })
  const pier = Math.min(2.2, wide * 0.24)
  for (const side of [1, -1]) addPier(model, side * (half - pier / 2), pier)
  const open = half - pier
  const under = new Facade(model, [-open, 0], [open, 0])
  under.sheet([rectangle(0, -0.4, under.length, DECK)], EDGE, 0)
  const steps = Math.round(DECK / STEP.high)
  for (let i = 0; i < steps; i++)
    model.box(
      [0, (i + 0.5) * STEP.deep, -0.3],
      [open * 2, STEP.deep, DECK - (i + 1) * STEP.high + 0.3],
      EDGE,
    )
  return [
    blockOf(model, [-gate, middle, gate, back], -0.5, TOWER.top),
    blockOf(model, [-half, back, half, 0], -0.5, SIDE.top),
    blockOf(model, [-open, 0, open, steps * STEP.deep], -0.5, DECK / 2),
  ]
}

/** The flat front of a gate: a deep pointed arch below a square field of carved stars, and a window on both sides. */
function addGateFront(
  model: Shaper,
  near: Shaper,
  front: number,
  wide: number,
  bridge: number,
): void {
  const half = wide / 2
  const { top, roof } = TOWER
  const [, middle] = model.local(TOWER.x, TOWER.y)
  const face = new Facade(model, [-half, front], [half, front])
  const gate: Arch = {
    ...{ middle: half, width: bridge * 0.4, foot: DECK, spring: DECK + 3.7, top: DECK + 6.1 },
  }
  const field = { half: bridge * 0.31, foot: DECK + 3.9, top: DECK + 8.7 }
  const windows = [-1, 1].map((side): Arch => ({
    ...{ middle: half + side * (half - 1.05), width: 0.85, foot: DECK + 4.1 },
    ...{ spring: DECK + 5.5, top: DECK + 6.2 },
  }))
  const recess = rectangle(half - field.half, DECK + 9, half + field.half, top - 0.35)
  face.wall(
    rectangle(0, -0.4, wide, top),
    [
      archedOpening(gate, 2.2, OLD, DARK_ROOM),
      ...windows.map((shape) => archedOpening(shape, 0.5, OLD, DARK_ROOM)),
      { shape: recess, deep: 0.12, side: EDGE, back: BRICK },
    ],
    BRICK,
  )
  const cut = { ...gate, width: gate.width + 1.1, top: gate.top + 0.75 }
  face.raised(
    [
      rectangle(half - field.half, field.foot, half + field.half, field.top),
      arch({ ...cut, foot: field.foot, spring: field.foot + 0.02 }),
    ],
    0,
    0.06,
    STARS,
  )
  const edge = 0.16
  face.raised(
    [
      rectangle(half - field.half - edge, DECK, half + field.half + edge, field.top + edge),
      rectangle(half - field.half, DECK + 0.01, half + field.half, field.top),
    ],
    0,
    0.1,
    EDGE,
  )
  addArchFrame(face, gate, 0.5, 0.1, EDGE)
  for (const window of windows) addArchFrame(face, window, 0.18, 0.04, EDGE)
  // Two worn lions of stone sit where the arch begins. From the street they are only small lumps.
  for (const side of [-1, 1])
    near.box(
      [side * (gate.width / 2 + 0.28), front + 0.16, gate.spring - 0.35],
      [0.5, 0.3, 0.42],
      STARS,
      { top: [0.7, 0.6], floor: true },
    )
  const fine = new Facade(near, [-half, front], [half, front])
  addTeeth(face, fine, top, BRICK, EDGE)
  // Its narrow sides lead back to the round tower, which covers their far end.
  for (const side of [1, -1]) {
    const [from, to]: [number, number] = side > 0 ? [front, middle] : [middle, front]
    const wall = new Facade(model, [side * half, from], [side * half, to])
    wall.sheet([rectangle(0, -0.4, wall.length, top)], BRICK, 0)
    const short = (mesh: Shaper): Facade =>
      new Facade(
        mesh,
        [side * half, side > 0 ? front : front - 3.2],
        [side * half, side > 0 ? front - 3.2 : front],
      )
    addTeeth(short(model), short(near), top, BRICK, EDGE)
  }
  const inside = [-half, front, half, front, half, middle, -half, middle]
  model.plate([inside], roof, ROOF)
  const behind = new Facade(model, [half, front - 0.45], [-half, front - 0.45])
  behind.sheet([rectangle(0, roof, wide, top)], BRICK, 0)
}

/** The wall on one side of a bridge: pointed niches inside, and outside two arches over the old ditch. */
function addSideWall(
  model: Shaper,
  near: Shaper,
  { side, half, back }: { readonly side: number; readonly half: number; readonly back: number },
): void {
  const { thick, top, bay } = SIDE
  const end = -PIER.deep + 0.1
  const wallAt = (mesh: Shaper, right: number, outwards: boolean): Facade => {
    const [from, to] = outwards === side > 0 ? [end, back] : [back, end]
    return new Facade(mesh, [right, from], [right, to])
  }
  const [out, inside] = [
    wallAt(model, side * half, true),
    wallAt(model, side * (half - thick), false),
  ]
  const { length } = out
  const ditch = [0.3, 0.72].map((share): Arch => ({
    ...{ middle: length * share, width: 3.3, foot: -0.35, spring: 0.2, top: 1.75 },
  }))
  out.wall(
    rectangle(0, -0.4, length, top),
    ditch.map((shape) => archedOpening(shape, 0.6, OLD, DARK_ROOM)),
    BRICK,
  )
  const count = Math.max(2, Math.round(length / bay))
  const niches = Array.from({ length: count }, (_, i): Arch => ({
    ...{ middle: ((i + 0.5) / count) * length, width: 1.95, foot: DECK + 0.35 },
    ...{ spring: DECK + 2, top: DECK + 3.5 },
  }))
  inside.wall(
    rectangle(0, DECK - 0.1, length, top),
    niches.map((shape) => archedOpening(shape, 0.6, OLD, OLD)),
    BRICK,
  )
  for (const niche of niches) addArchFrame(inside, niche, 0.2, 0.04, EDGE)
  inside.raised([rectangle(0, DECK + 3.95, length, DECK + 4.12)], 0, 0.1, EDGE)
  const [fineOut, fineIn] = [
    wallAt(near, side * half, true),
    wallAt(near, side * (half - thick), false),
  ]
  addSlits(fineOut, 5.6, 2.3, [0.2, 0.65])
  addSlits(fineIn, DECK + 4.35, 1.5, [0.32, 0.75])
  addTeeth(out, fineOut, top, BRICK, EDGE)
  const [a, b] = [side * half, side * (half - thick)]
  const ring = side > 0 ? [b, end, a, end, a, back, b, back] : [a, end, b, end, b, back, a, back]
  model.plate([ring], top, EDGE)
  // Its end stands above the lower block in front of it.
  const close = new Facade(model, [Math.min(a, b), end], [Math.max(a, b), end])
  close.sheet([rectangle(0, DECK, thick, top)], BRICK, 0)
}

/** The block at the outer end of a side wall, with a niche that looks at whoever arrives. */
function addPier(model: Shaper, right: number, wide: number): void {
  const { deep, top } = PIER
  const [left, end] = [right - wide / 2, right + wide / 2]
  const face = new Facade(model, [left, 0], [end, 0])
  const shape: Arch = {
    ...{ middle: wide / 2, width: wide * 0.55, foot: DECK + 0.1, spring: DECK + 1.5 },
    ...{ top: DECK + 2.5 },
  }
  face.wall(rectangle(0, -0.4, wide, top), [archedOpening(shape, 0.7, OLD, OLD)], BRICK)
  addArchFrame(face, shape, 0.16, 0.05, EDGE)
  const block = [left, 0, end, 0, end, -deep, left, -deep]
  for (const wall of facadesOf(model, block).slice(1))
    wall.sheet([rectangle(0, -0.4, wall.length, top)], BRICK, 0)
  model.box([right, -deep / 2, top], [wide + 0.14, deep + 0.14, 0.18], EDGE)
}

type Piece = readonly [ax: number, ay: number, bx: number, by: number]

/** The straight parts of the wall. The short ones only turn a corner or cross the stairs of the gate. */
const longPieces = (line: readonly number[]): Piece[] =>
  Array.from({ length: line.length / 2 - 1 }, (_, i): Piece => {
    const [ax = 0, ay = 0, bx = 0, by = 0] = line.slice(i * 2, i * 2 + 4)
    return [ax, ay, bx, by]
  }).filter(([ax, ay, bx, by]) => Math.hypot(bx - ax, by - ay) > WALL.longest)

/** The high wall: a dozen pointed niches look at the city, and its other side is closed. */
function addCityWall(
  [ax, ay, bx, by]: Piece,
  { main, near }: Pick<Parameters<ModelBuilder>[1], 'main' | 'near'>,
  besideGate: boolean,
): readonly Solid[] {
  const { thick, top, bay, walk, parapet } = WALL
  const length = Math.hypot(bx - ax, by - ay)
  // Its front looks to the south-west, at the city.
  const model = new Shaper(main, ax, ay, Math.atan2(by - ay, bx - ax))
  const fine = model.into(near)
  const half = thick / 2
  const [city, field] = [model, fine].map((mesh) => ({
    front: new Facade(mesh, [-0.4, half], [length + 0.4, half]),
    back: new Facade(mesh, [length + 0.4, -half], [-0.4, -half]),
  })) as [Record<'front' | 'back', Facade>, Record<'front' | 'back', Facade>]
  const count = Math.round(length / bay)
  const niches = Array.from({ length: count }, (_, i): Arch => ({
    ...{ middle: ((i + 0.5) / count) * city.front.length, width: 2.35, foot: DECK + 0.1 },
    ...{ spring: DECK + 1.35, top: DECK + 2.75 },
  }))
  city.front.wall(
    rectangle(0, -0.4, city.front.length, walk),
    niches.map((shape) => archedOpening(shape, 0.95, OLD, OLD)),
    BRICK,
  )
  city.front.raised([rectangle(0, DECK - 0.25, city.front.length, DECK)], 0, 0.3, EDGE)
  city.back.sheet([rectangle(0, -0.4, city.back.length, top)], BRICK, 0)
  for (const niche of niches) {
    addArchFrame(city.front, niche, 0.22, 0.04, EDGE)
    field.front.sheet(
      [arch({ ...niche, width: 0.55, foot: DECK + 0.9, spring: DECK + 1.5, top: DECK + 1.9 })],
      DARK_ROOM,
      -0.92,
    )
  }
  // Above the niches, the parapet stands at the outer edge of the walk.
  const inner = (mesh: Shaper): Facade =>
    new Facade(mesh, [-0.4, parapet - half], [length + 0.4, parapet - half])
  inner(model).sheet([rectangle(0, walk, length + 0.8, top)], BRICK, 0)
  addSlits(inner(fine), walk + 0.45, 1.66, [0.3, 0.6])
  addSlits(field.back, 5.4, 3.3, [0.2, 0.7])
  addTeeth(city.back, field.back, top, BRICK, EDGE)
  const strip = (from: number, to: number): number[] => [
    ...[-0.4, from, length + 0.4, from, length + 0.4, to, -0.4, to],
  ]
  model.plate([strip(half, parapet - half)], walk, EDGE)
  model.plate([strip(parapet - half, -half)], top, EDGE)
  city.front.raised([rectangle(0, walk - 0.16, length + 0.8, walk)], 0, 0.1, EDGE)
  const solid = blockOf(model, [-0.4, -half, length + 0.4, half], -0.5, top)
  if (!besideGate) return [solid]
  return [
    solid,
    ...addStairs(model, length),
    ...addOldGraves(model, length),
    addTurret(model, length),
  ]
}

/** Stairs of brick along the wall, up to the walk behind its teeth. */
function addStairs(model: Shaper, length: number): readonly Solid[] {
  const [steps, deep, wide] = [26, 0.27, 1.1]
  const front = WALL.thick / 2 + wide / 2
  const from = length - 2.4
  for (let i = 0; i < steps; i++)
    model.box(
      [from - (i + 0.5) * deep, front, -0.3],
      [deep, wide, 0.5 + (i * WALL.walk) / steps],
      EDGE,
    )
  const half = wide / 2
  return [
    blockOf(model, [from - steps * deep, front - half, from, front + half], -0.5, WALL.top / 2),
  ]
}

/** A half-round turret closes the corner between the city wall and the bridge. */
function addTurret(model: Shaper, length: number): Solid {
  const place = [length + 0.9, 0.2] as const
  addStages(
    model,
    [place[0], place[1], -0.4],
    [
      { high: WALL.top + 0.4, foot: 1.75, stuff: BRICK },
      { high: 0.95, foot: 1.82, stuff: EDGE },
    ],
    20,
  )
  return roundOf(model, place, 1.75, -0.5, WALL.top + 0.95)
}

/** Old graves lie in front of the wall, inside a low wall with a round corner. */
function addOldGraves(model: Shaper, length: number): readonly Solid[] {
  const [left, right, out] = [1, length - 12, 15]
  const from = WALL.thick / 2
  const line = [
    ...[right, from, right + 0.6, out - 5, right - 1.2, out - 1.8, right - 4.5, out],
    ...[left + 3, out + 0.8, left, out - 1, left, from],
  ]
  const fence = addLowWall(model, { line, high: 1.7, thick: 0.34, stuff: OLD, edge: EDGE })
  const graves = addGraves(model, {
    ...{ ring: line, around: [], gap: 1.4, full: 0.85, seed: 1123 },
  })
  return [...fence, ...graves]
}

/** Behind the gate, only the lower part of the wall is left. */
function addRuin(model: Shaper, [ax, ay, bx, by]: Piece): readonly Solid[] {
  const line = [...model.local(ax, ay), ...model.local(bx, by)]
  return addLowWall(model, { line, high: WALL.low, thick: 1.3, stuff: OLD, edge: EDGE })
}
