import { Facade, facadesOf } from '../../kit/facade.ts'
import { addStepped, block } from '../../kit/hall.ts'
import { arch, rectangle, type Arch } from '../../kit/outlines.ts'
import { addArchFrame, archedOpening } from '../../kit/parts.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { smooth, stone, tiles } from '../../kit/stuff.ts'
import { addLamassu } from './lamassu.ts'
import { addRelief } from './relief.ts'

const PLASTER = smooth('#ead7a4')
const EDGE = smooth('#f0e1b6')
const BLOCKS = stone('#e6d5aa', 0.35)
const BLUE = smooth('#1f6fb5')
const BAND = tiles('plain', '#2a6fae', 0.28)
const WHITE = smooth('#f1ead6')
const ROOF = smooth('#cdbb8d')
const PAVING = smooth('#c9bfa8')

/**
 * Metres. Widths come from the map and the arch from Wikipedia. Heights were measured in the photo of 2024, where the
 * tower of the museum, 17 m high, gives the scale.
 */
export const GATE = { half: 11.9, deep: 5.3, tower: 14.5 } as const
/** Where a tower begins and ends, and how far the lower parts stand back behind its front. */
const TOWER = { from: 3.5, to: 10, back: 1.3 } as const
const UP = { foot: 1.6, frame: 10.6, ledge: 11.2, niche: 11.9, band: 13.25, teeth: 13.7 } as const
const LOW = { band: 10.4, teeth: 10.8, top: 11.5 } as const
const ARCH: Arch = {
  ...{ middle: TOWER.from, width: 4.58, foot: 0.05, spring: 3.71, top: 6 },
  ...{ style: 'round', steps: 12 },
}

/** Two towers with teeth of stone, and a round arch between them that two winged bulls guard. */
export function addGate(model: Shaper, near: Shaper): void {
  const { half, deep } = GATE
  for (const side of [-1, 1]) {
    const [from, to] = side < 0 ? [-TOWER.to, -TOWER.from] : [TOWER.from, TOWER.to]
    const ring = block(from, -deep, to, deep)
    const walls = facadesOf(model, ring)
    const [front, , back] = walls
    walls.forEach((wall) => {
      const framed = wall === front || wall === back
      wall.wall(
        rectangle(0, -0.4, wall.length, UP.teeth),
        framed ? [{ shape: frameOf(wall, 0), deep: 0.12, side: EDGE, back: null }] : [],
        PLASTER,
      )
      if (framed) addFrame(wall)
      addTop(wall, wall.on(near), UP.band, UP.teeth, 0.8)
      wall.box(wall.length / 2, UP.ledge, 0, [wall.length + 0.1, 0.09, 0.12], EDGE)
      for (const step of [-1, 0, 1]) addNiche(wall, wall.length / 2 + step * (wall.length / 3.6))
      addFoot(wall)
    })
    model.plate([ring], UP.teeth, ROOF)
    const outer = side < 0 ? [-half, -TOWER.to] : [TOWER.to, half]
    const shoulder = block(outer[0] ?? 0, -deep + TOWER.back, outer[1] ?? 0, deep - TOWER.back)
    model.plate([shoulder], LOW.teeth, ROOF)
    for (const wall of facadesOf(model, shoulder)) {
      wall.wall(rectangle(0, -0.4, wall.length, LOW.teeth), [], PLASTER)
      addTop(wall, wall.on(near), LOW.band, LOW.teeth, LOW.top - LOW.teeth)
      addFoot(wall)
    }
  }
  addMiddle(model, near)
}

/** The wall with the arch, a little behind the towers. */
function addMiddle(model: Shaper, near: Shaper): void {
  const { from, back: behind } = TOWER
  const reach = GATE.deep - behind
  const front = new Facade(model, [-from, reach], [from, reach])
  const back = front.behind(reach * 2)
  front.wall(
    rectangle(0, -0.4, front.length, LOW.teeth),
    [archedOpening(ARCH, reach * 2, EDGE, null)],
    PLASTER,
  )
  back.wall(
    rectangle(0, -0.4, back.length, LOW.teeth),
    [archedOpening(ARCH, 0, EDGE, null)],
    PLASTER,
  )
  model.plate([block(-from, -reach, from, reach)], LOW.teeth, ROOF)
  model.box([0, 0, -0.2], [ARCH.width + 1.2, GATE.deep * 2 + 3, 0.26], PAVING)
  for (const wall of [front, back]) {
    addTop(wall, wall.on(near), LOW.band, LOW.teeth, LOW.top - LOW.teeth)
    addArchFrame(wall, ARCH, 0.28, 0.06, EDGE)
    addBand(wall)
  }
  addRelief(front, front.on(near))
  for (const side of [-1, 1]) addLamassu(model, near, side, reach)
}

/** A blue band with white flowers runs over the arch and turns outwards at both ends. */
function addBand(wall: Facade): void {
  const { middle, spring, top, width } = ARCH
  const [low, high] = [0.3, 1.16]
  const bow = (by: number): number[][] => {
    const line = arch({ ...ARCH, width: width + by * 2, top: top + by, foot: spring })
    return Array.from({ length: line.length / 2 }, (_, i) => line.slice(i * 2, i * 2 + 2)).slice(2)
  }
  // One outline out and back again. An arch inside an arch would leave a thin line across the passage.
  const between = (inner: number, outer: number): number[] =>
    [...bow(outer), ...bow(inner).reverse()].flat()
  wall.raised([between(low, high)], 0, 0.1, BAND)
  for (const by of [low + 0.05, high - 0.07]) wall.raised([between(by, by + 0.05)], 0, 0.13, WHITE)
  const reach = width / 2 + low
  for (const side of [-1, 1]) {
    const [near, far] = [middle + side * reach, side < 0 ? 0.02 : wall.length - 0.02]
    wall.raised(
      [rectangle(Math.min(near, far), spring - 0.75, Math.max(near, far), spring + 0.1)],
      0,
      0.1,
      BAND,
    )
  }
  const flowers = 11
  const radius = width / 2 + (low + high) / 2
  for (let i = 0; i < flowers; i++) {
    const angle = ((i + 0.5) / flowers) * Math.PI
    const [x, y] = [middle + Math.cos(angle) * radius, spring + Math.sin(angle) * radius]
    wall.disc(x, y, 0.24, 0.1, 0.13, WHITE)
    wall.disc(x, y, 0.09, 0.13, 0.15, BLUE)
  }
}

const STEPS = 4
/** One of several frames inside each other. Every one is narrower and ends lower, so the top looks like stairs. */
const frameOf = ({ length }: Facade, step: number): number[] =>
  rectangle(1.05 + step * 0.34, UP.foot + 0.12, length - 1.05 - step * 0.34, UP.frame - step * 0.42)

function addFrame(wall: Facade): void {
  for (let step = 0; step < STEPS; step++) {
    const out = -0.12 * (step + 1)
    const last = step === STEPS - 1
    wall.sheet(
      last ? [frameOf(wall, step)] : [frameOf(wall, step), frameOf(wall, step + 1)],
      PLASTER,
      out,
    )
    if (!last) wall.edge(frameOf(wall, step + 1), out - 0.12, out, EDGE, true)
  }
  // Rounded ribs fill the innermost frame.
  const inner = frameOf(wall, STEPS - 1)
  const [left = 0, foot = 0, right = 0, , , top = 0] = inner
  const ribs = 5
  const wide = (right - left) / ribs
  for (let i = 0; i < ribs; i++) {
    const shape = Array.from({ length: 6 }, (_, k) => {
      const angle = Math.PI - (k / 5) * Math.PI
      return [
        left + (i + 0.5) * wide + (Math.cos(angle) * wide) / 2,
        Math.sin(angle) * wide * 0.42,
      ] as const
    })
    shape.slice(1).forEach(([b, outB], k) => {
      const [a, outA] = shape[k] ?? [0, 0]
      const base = -0.12 * STEPS
      wall.strip([a, base + outA], [b, base + outB], foot, top, PLASTER)
    })
  }
}

/** A band of blue and white tiles, and stepped teeth on top of it. */
function addTop(wall: Facade, fine: Facade, band: number, teeth: number, high: number): void {
  const { length } = wall
  wall.raised([rectangle(0, band - 0.1, length, teeth)], 0, 0.1, EDGE)
  wall.sheet([rectangle(0, band, length, band + 0.3)], BAND, 0.11)
  const count = Math.round(length / 0.46)
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) / count) * length
    fine.sheet([rectangle(along - 0.09, band + 0.07, along + 0.09, band + 0.23)], WHITE, 0.12)
  }
  addStepped(wall, teeth, [0.66, high], EDGE, 0.08)
}

/** Small arched windows outlined in blue. */
function addNiche(wall: Facade, middle: number): void {
  const shape: Arch = {
    ...{ middle, width: 0.42, foot: UP.niche, spring: UP.niche + 0.45, top: UP.niche + 0.66 },
    style: 'round',
  }
  addArchFrame(wall, shape, 0.13, 0.05, BLUE)
  wall.sheet([arch(shape)], smooth('#b6a274'), 0.02)
}

/** Large pale blocks with a thin blue line on top. */
function addFoot(wall: Facade): void {
  wall.raised([rectangle(0, -0.4, wall.length, UP.foot)], 0, 0.07, BLOCKS)
  wall.raised([rectangle(0, UP.foot, wall.length, UP.foot + 0.08)], 0, 0.08, BLUE)
}
