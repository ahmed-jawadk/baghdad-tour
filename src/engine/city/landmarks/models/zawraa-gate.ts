import { LATTICES } from '@/engine/city/build/lattices.ts'
import { Facade, facadesOf } from '../kit/facade.ts'
import { arch, rectangle } from '../kit/outlines.ts'
import type { Local, Shaper } from '../kit/shaper.ts'
import { brick, smooth } from '../kit/stuff.ts'
import { blockOf, outlineOf, standOn, type ModelBuilder, type Mural, type Solid } from '../model.ts'
import {
  ARCH,
  BEAM,
  BRICK,
  EDGE,
  GATE,
  SMOOTH,
  STONE,
  TOWER,
  WALL,
  WALLS,
} from './zawraa-gate/plan.ts'
import { addCornice, addTower } from './zawraa-gate/tower.ts'

/** From the gate to شارع دمشق. */
const STREET = [-0.477, 0.879] as const
const ROSE = brick('#c08a72', 0.5)
const PAVING = smooth('#b3a892')
/** Behind the murals, and all that you see of them from far away. */
const GROUND = smooth('#7d5a3f')
const IRON = smooth('#1f5a43')

/** The main gate of متنزه الزوراء: two brick towers with a beam of stone, an arch that stands alone, and two pictures. */
export const buildZawraaGate: ModelBuilder = (site, { main, near, lattice, murals }) => {
  const model = standOn(outlineOf(site), STREET, main)
  const fine = model.into(near)
  for (const side of [-1, 1] as const) addTower(model, fine, side)
  addBeam(model)
  addArch(model)
  for (const side of [-1, 1] as const) addLeaf(model.into(lattice), side)
  const [left, right] = WALLS
  const apron = [left.from, right.to, right.from, [GATE.half, -5], [-GATE.half, -5], left.to]
  model.plate([apron.flat()], 0.06, PAVING)
  const { half, deep } = GATE
  const jamb = ARCH.inner / 2
  return [
    blockOf(model, [-half, -deep, -TOWER.from, deep], -0.5, TOWER.top),
    blockOf(model, [TOWER.from, -deep, half, deep], -0.5, TOWER.top),
    blockOf(model, [-TOWER.from, -BEAM.deep, TOWER.from, BEAM.deep], BEAM.foot, BEAM.top),
    ...[-1, 1].map((side) => {
      const [a, b] = [side * jamb, (side * ARCH.outer) / 2]
      return blockOf(
        model,
        [Math.min(a, b), -ARCH.deep, Math.max(a, b), ARCH.deep],
        -0.5,
        ARCH.outerTop,
      )
    }),
    addWall(model, murals, WALLS[0], 'zawraa-left'),
    addWall(model, murals, WALLS[1], 'zawraa-right'),
  ]
}

/** The beam gets narrower downwards, so that its lower half lies in the shade. */
function addBeam(model: Shaper): void {
  const { foot, edge, top, deep, below } = BEAM
  const reach = TOWER.from
  const strip = (
    a: readonly [number, number],
    b: readonly [number, number],
    stuff = STONE,
  ): void => {
    const corners: Local[] = [
      [-reach, a[0], a[1]],
      [reach, a[0], a[1]],
      [reach, b[0], b[1]],
      [-reach, b[0], b[1]],
    ]
    model.face(corners, stuff)
    // The same on the side of the park.
    model.face(
      corners.map(([x, y, z]): Local => [-x, -y, z]),
      stuff,
    )
  }
  const cornice = TOWER.cornice - 0.2
  strip([deep, edge], [deep, cornice])
  strip([below, foot], [deep, edge], SMOOTH)
  model.plate(
    [[-reach, -below, reach, -below, reach, below, -reach, below].map((n) => n)],
    foot,
    SMOOTH,
    true,
  )
  addCornice(model, [0, 0, cornice], [reach * 2, deep * 2, top - cornice], 0.5, SMOOTH)
}

/** The line of an arch from its right foot over the top to its left foot. */
function bow(width: number, top: number): number[][] {
  const line = arch({
    middle: ARCH.outer / 2,
    width,
    foot: -0.3,
    spring: ARCH.spring,
    top,
    steps: 9,
  })
  const points = Array.from({ length: line.length / 2 }, (_, i) => line.slice(i * 2, i * 2 + 2))
  return [...points.slice(1), ...points.slice(0, 1)]
}

/** The shape between two arches, `grow` metres narrower on both sides. */
const ring = (grow: number): number[] =>
  [
    ...bow(ARCH.outer - grow * 2, ARCH.outerTop - grow),
    ...bow(ARCH.inner + grow * 2, ARCH.innerTop + grow).reverse(),
  ].flat()

function addArch(model: Shaper): void {
  const half = ARCH.outer / 2
  const front = new Facade(model, [-half, ARCH.deep], [half, ARCH.deep])
  const back = front.behind(ARCH.deep * 2)
  front.raised([ring(0)], -ARCH.deep * 2, 0, STONE)
  back.sheet([ring(0)], STONE, 0)
  for (const wall of [front, back]) wall.raised([ring(0.33)], 0, 0.03, ROSE)
}

/** A leaf of the iron gate. It stands open, along the inside of the arch. */
function addLeaf(lattice: Shaper, side: 1 | -1): void {
  const right = side * (ARCH.inner / 2 - 0.12)
  const kind = LATTICES.indexOf('diamonds')
  const corners = (
    [
      [-ARCH.deep, 0.1],
      [ARCH.deep - 1, 0.1],
      [ARCH.deep - 1, 1.9],
      [-ARCH.deep, 2.4],
    ] as const
  ).map(([front, up]) =>
    lattice.corner(
      [right, front, up],
      [-side, 0, 0],
      { ...IRON, detail: () => [front, up, kind, 0] },
      front,
      up,
      2.4,
    ),
  ) as [number, number, number, number]
  const [a, b, c, d] = side > 0 ? corners : ([...corners].reverse() as typeof corners)
  lattice.triangle(a, b, c)
  lattice.triangle(a, c, d)
}

/** A wall of brick with one of the two murals by غازي السعودي in a recess. */
function addWall(
  model: Shaper,
  murals: Mural[],
  wall: (typeof WALLS)[number],
  name: Mural['name'],
): Solid {
  const { high, cornice, thick } = WALL
  const front = new Facade(model, wall.from, wall.to)
  const ends = [front.place(0, 0, 0), front.place(front.length, 0, 0)]
  const behind = [front.place(front.length, 0, -thick), front.place(0, 0, -thick)]
  const outline = [...ends, ...behind].flatMap(([right, forward]) => [right, forward])
  const frame = [1.1, 1.05, front.length - 1.1, high - 0.45] as const
  facadesOf(model, outline).forEach((face, i) => {
    const whole = rectangle(0, -0.4, face.length, high)
    const hole = { shape: rectangle(...frame), deep: 0.25, side: EDGE, back: null }
    face.wall(whole, i === 0 ? [hole] : [], BRICK)
    if (i === 0) face.sheet([rectangle(...frame)], GROUND, -0.25)
  })
  const [left, foot, end, top] = frame
  const corners = [
    [left, foot],
    [end, foot],
    [end, top],
    [left, top],
  ] as const
  murals.push({
    name,
    corners: corners.map(([along, up]) => model.world(front.place(along, up, -0.22))),
  })
  const [right, forward] = front.place(front.length / 2, 0, -thick / 2)
  const turn = Math.atan2(wall.from[1] - wall.to[1], wall.to[0] - wall.from[0])
  const crown = model.at(right, forward, turn)
  addCornice(crown, [0, 0, high], [front.length, thick, cornice], 0.35, SMOOTH)
  return { ring: model.worldRing(outline), foot: -0.5, top: high + cornice }
}
