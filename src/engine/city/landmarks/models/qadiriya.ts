import type { LandmarkSite } from '@/shared/landmarks.ts'
import { reversed, turn } from '@/shared/outline.ts'
import { facadesOf, type Facade } from '../kit/facade.ts'
import { longest, wallsFacing } from '../kit/hall.ts'
import type { Shaper } from '../kit/shaper.ts'
import { outlineOf, roundOf, standOn, type ModelBuilder, type Solid } from '../model.ts'
import {
  addBalustrade,
  addClosure,
  addFence,
  addFloor,
  addStreetLamp,
  addUmbrellas,
  type Meshes,
} from './qadiriya/court.ts'
import { addDomes } from './qadiriya/domes.ts'
import { FLAT_ROOF, STRIPED_MINARET, STRIPED_PLACE, UP } from './qadiriya/sizes.ts'
import {
  addBrickMinaret,
  addClockTower,
  addStoneMinaret,
  STONE_TIP,
  addStripedMinaret,
} from './qadiriya/towers.ts'
import {
  addCourtWall,
  addGate,
  addPlainWall,
  addStoneWall,
  addStreetWall,
} from './qadiriya/walls.ts'

/** Where the buildings stand in data/reference/landmarks.json. */
const PART = {
  ...{ hall: 0, street: 1, side: 2, gate: 3, north: 4, east: 5, front: 6 },
  umbrellas: [7, 8, 9, 10, 11],
} as const

/** Directions of the model: it looks at the courtyard, to the north-east. */
const COURT = [0, 1] as const
const STREET = [1, 0] as const
const KIFAH = [0, -1] as const

/** الحضرة القادرية: seen from outside and from the air only. Every way into the courtyard is closed. */
export const buildQadiriya: ModelBuilder = (site, { main, near, lattice }) => {
  const model = standOn(outlineOf(site), [0.7, 0.72], main)
  const meshes: Meshes = { model, near: model.into(near), lattice: model.into(lattice) }
  const ringOf = (part: number): number[] => model.localRing(outlineOf(site, part))

  addHallWalls(meshes, ringOf(PART.hall))
  addStreetWing(meshes, ringOf(PART.street))
  const side = ringOf(PART.side)
  addRoof(model, side, UP.court)
  const open = wallsFacing(facadesOf(model, side), COURT)
  for (const wall of facadesOf(model, side))
    if (open.some((one) => same(one, wall))) addCourtWall(wall, wall.on(meshes.near))
    else addPlainWall(wall, UP.court)
  for (const part of [PART.gate, PART.north, PART.east])
    addStoneBuilding(meshes, ringOf(part), { top: UP.stone, rows: 2 })
  addStoneBuilding(meshes, ringOf(PART.front), { top: UP.front, rows: 1 })
  const entrance = addEntrance(meshes)

  const domes = addDomes(model, site.rounds)
  const towers = addTowers(site, meshes)
  return [
    ...[PART.hall, PART.side].map((part) => solidOf(site, part, UP.court)),
    solidOf(site, PART.street, UP.street),
    ...[PART.gate, PART.north, PART.east].map((part) => solidOf(site, part, UP.stone)),
    solidOf(site, PART.front, UP.front),
    ...[...entrance, ...domes, ...towers, ...addCourt(site, meshes)],
  ]
}

const solidOf = (site: LandmarkSite, part: number, top: number): Solid => ({
  ring: outlineOf(site, part),
  foot: -0.5,
  top,
})

const same = (a: Facade, b: Facade): boolean => {
  const [p, q] = [a.place(0, 0, 0), b.place(0, 0, 0)]
  return Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.1
}

const addRoof = (model: Shaper, ring: readonly number[], up: number): void =>
  model.plate([ring], up, FLAT_ROOF)

/** The hall with the two large domes. Its long side and the wing beside the minaret look at the courtyard. */
function addHallWalls({ model, near }: Meshes, ring: readonly number[]): void {
  addRoof(model, ring, UP.court)
  const walls = facadesOf(model, ring)
  const court = [...wallsFacing(walls, COURT), ...wallsFacing(walls, STREET)].filter(
    ({ length }) => length > 8,
  )
  for (const wall of walls)
    if (court.some((one) => same(one, wall))) addCourtWall(wall, wall.on(near))
    else addPlainWall(wall, UP.court)
}

/** The long wall on the street, with the wooden balcony near the gate and lamps in front of it. */
function addStreetWing({ model, near }: Meshes, ring: readonly number[]): void {
  addRoof(model, ring, UP.street)
  const walls = facadesOf(model, ring)
  const street = longest(wallsFacing(walls, STREET))
  const corner = longest(wallsFacing(walls, KIFAH))
  for (const wall of walls)
    if (same(wall, street)) addStreetWall(wall, near, { balcony: [1, 2] })
    else if (same(wall, corner)) addStreetWall(wall, near)
    else addPlainWall(wall, UP.street)
  const lamps = Math.round(street.length / 6)
  for (let i = 0; i < lamps; i++) {
    const [x, y] = street.place(((i + 0.5) / lamps) * street.length, 0, 2.2)
    addStreetLamp(near, [x, y])
  }
}

function addStoneBuilding(
  { model, near }: Meshes,
  ring: readonly number[],
  options: { readonly top: number; readonly rows: 1 | 2 },
): void {
  addRoof(model, ring, options.top)
  for (const wall of facadesOf(model, ring)) addStoneWall(wall, near, options)
}

/** World metres, from the corners of its neighbours on the map. The gate closes the gap between two buildings. */
const ENTRANCE = [-100.3, 1037.1, -105.1, 1030.9, -98.6, 1026.4, -97.9, 1021.5, -87.7, 1027.7]

function addEntrance({ model, near }: Meshes): Solid[] {
  const ring = turn(ENTRANCE) > 0 ? ENTRANCE : reversed(ENTRANCE)
  const own = model.localRing(ring)
  addRoof(model, own, UP.court)
  const walls = facadesOf(model, own)
  const gate = longest(wallsFacing(walls, STREET))
  for (const wall of walls) {
    if (same(wall, gate)) addGate(wall, near)
    else if (wallsFacing([wall], COURT).length > 0) addCourtWall(wall, wall.on(near))
    else addPlainWall(wall, UP.court)
  }
  const back = gate.behind(2.6)
  addPlainWall(back, UP.gate)
  const [a, b, c, d] = [
    gate.place(0, 0, 0),
    gate.place(gate.length, 0, 0),
    gate.place(gate.length, 0, -2.6),
    gate.place(0, 0, -2.6),
  ]
  const block = [a, b, c, d].flatMap(([right, front]) => [right, front])
  addRoof(model, block, UP.gate)
  for (const wall of facadesOf(model, block).filter(({ length }) => length < 4))
    addPlainWall(wall, UP.gate)
  return [
    { ring, foot: -0.5, top: UP.court },
    { ring: model.worldRing(block), foot: UP.court, top: UP.gate },
  ]
}

function addTowers(site: LandmarkSite, { model, near }: Meshes): Solid[] {
  const towers = site.rounds.filter(({ tower }) => tower)
  // The map has the clock tower as a minaret too. From north to south:
  const [clock, minaret, tall] = [...towers].sort((a, b) => b.y - a.y)
  if (!clock || !minaret || !tall)
    throw new Error('The towers of الحضرة القادرية are not on the map')
  const places = {
    clock: model.local(clock.x, clock.y),
    brick: model.local(minaret.x, minaret.y),
    striped: model.local(STRIPED_PLACE.x, STRIPED_PLACE.y),
    stone: model.local(tall.x, tall.y),
  }
  addClockTower(model.at(...places.clock), near.at(...places.clock))
  addBrickMinaret(model, near, places.brick, minaret.radius)
  addStripedMinaret(model, near, places.striped)
  addStoneMinaret(model, near, places.stone, tall.radius)
  return [
    roundOf(model, places.clock, 2.7, -0.5, 26.4),
    roundOf(model, places.brick, minaret.radius, -0.5, 22.5),
    roundOf(model, places.striped, 1.4, UP.court, STRIPED_MINARET.tip),
    roundOf(model, places.stone, tall.radius, -0.5, STONE_TIP),
  ]
}

/** World metres: two gaps between buildings that the map leaves open. */
const GAPS = [
  [-3.6, 938, -8.8, 931.2],
  [-72.3, 1073.6, -61.7, 1087.4],
] as const

function addCourt(site: LandmarkSite, meshes: Meshes): Solid[] {
  const { model } = meshes
  const court = site.court ?? []
  addFloor(model, model.localRing(turn(court) > 0 ? court : reversed(court)))
  const umbrellas = PART.umbrellas.map((part) => model.localRing(outlineOf(site, part)))
  const solids = addUmbrellas(meshes, umbrellas)
  // The marble railing runs in front of the umbrellas, parallel to the hall.
  const hall = longest(wallsFacing(facadesOf(model, model.localRing(outlineOf(site))), COURT))
  const [from, to] = [hall.place(7, 0, 15.5), hall.place(hall.length - 9, 0, 15.5)]
  addBalustrade(meshes, [from[0], from[1]], [to[0], to[1]])
  for (const [ax, ay, bx, by] of GAPS)
    solids.push(addClosure(meshes, model.local(ax, ay), model.local(bx, by)))
  for (const line of site.walls ?? []) solids.push(...addFence(meshes, model.localRing(line)))
  return solids
}
