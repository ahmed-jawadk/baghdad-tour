import { describe, expect, it } from 'vitest'
import { LAYERS } from '../../src/config/city.ts'
import { ARCADE, SIGN, YARD } from '../../src/config/facade.ts'
import {
  badgePicture,
  BADGES,
  SHABANDAR_SIGN,
  signPicture,
  LETTERING,
  SIGNS,
} from '../../src/content/shop-signs.ts'
import { FINISHES, NUMBERS_PER_BOX, type Finish } from '../../src/engine/city/build/box-writer.ts'
import { layOutLots } from '../../src/engine/city/build/lots.ts'
import { SURFACES, type MeshData, type Surface } from '../../src/engine/city/build/mesh-writer.ts'
import { buildTile } from '../../src/engine/city/build/tile-build.ts'
import { BADGE_TOP, SHEET } from '../../src/engine/city/look/sign-layout.ts'
import { buildRideData } from '../../src/engine/ride/ride-data.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { insideShape } from '../../src/engine/world/geometry.ts'
import { moveEdges, turn } from '../../src/shared/outline.ts'
import {
  NOTHING_PLANTED,
  SHOP_STREETS,
  type Building,
  type RoadPiece,
  type Tile,
} from '../../src/shared/tile.ts'
import { wrongTriangles } from './triangles.ts'

const block = (x: number, y: number, wide: number, deep: number): number[] => [
  ...[x, y, x + wide, y],
  ...[x + wide, y + deep, x, y + deep],
]
const building = (rings: number[][], more: Partial<Building> = {}): Building => ({
  ...{ kind: 'house', source: 'plot', style: 'modern', height: 7.7, heightEstimated: true },
  ...{ name: null, landmark: false, rings },
  ...more,
})
/** Runs from west to east at y = 50, so houses stand north of it. */
const street = (more: Partial<RoadPiece> = {}): RoadPiece => ({
  ...{ kind: 'street', oneway: false, bridge: false, tunnel: false, link: false },
  ...{ restricted: false, shops: 'none', level: 0, width: 6, name: null },
  points: [0, 50, 256, 50],
  heights: null,
  ...more,
})
const tile = (more: Partial<Tile>): Tile => ({
  ...{
    tx: 0,
    ty: 0,
    roads: [],
    areas: [],
    buildings: [],
    pavements: [],
    ...NOTHING_PLANTED,
    beyond: [],
    tracks: [],
  },
  ...more,
})

const count = (list: Float32Array, finish: Finish): number =>
  Array.from(
    { length: list.length / NUMBERS_PER_BOX },
    (_, i) => list[i * NUMBERS_PER_BOX + 8],
  ).filter((code) => code === FINISHES.indexOf(finish)).length
const corners = (mesh: MeshData | null, surface: Surface): number =>
  [...(mesh?.colour ?? [])].filter((c, i) => i % 4 === 3 && SURFACES[c] === surface).length

describe('moving single edges of an outline', () => {
  it('moves only the front and keeps the sides straight', () => {
    const moved = moveEdges(block(0, 0, 10, 20), [3, 0, 0, 0])
    expect(moved?.ring).toEqual([0, 3, 10, 3, 10, 20, 0, 20])
    expect(moved?.edges[0]).toEqual([0, 3, 10, 3])
  })

  it('leaves a step where only one half of a straight front moves', () => {
    const ring = [0, 0, 5, 0, 10, 0, 10, 20, 0, 20]
    const moved = moveEdges(ring, [3, 0, 0, 0, 0])
    expect(turn(moved?.ring ?? []) / 2).toBeCloseTo(200 - 15)
  })

  it('refuses to turn a shape inside out', () => {
    expect(moveEdges(block(0, 0, 10, 4), [5, 0, 0, 0])).toBeNull()
  })
})

describe('Al-Rashid Street', () => {
  const house = building([block(100, 58, 16, 18)], {
    style: 'arcade',
    height: 11.9,
    source: 'traced',
  })
  const rashid = street({ kind: 'secondary', width: 10, shops: 'mixed' })
  const city = tile({ buildings: [house], roads: [rashid] })

  it('puts the upper floors on columns and the shops behind them', () => {
    const [lot] = layOutLots(city)
    expect(lot?.arcade?.columns).toHaveLength(4)
    for (const [x, y] of lot?.arcade?.columns ?? [])
      expect(insideShape(x, y, house.rings)).toBe(true)
    expect(lot?.arcade?.ground.filter((_, i) => i % 2 === 1).sort()).toEqual([61, 61, 76, 76])
    const { buildings, boxes } = buildTile(city)
    if (!buildings) throw new Error('nothing was built')
    expect(wrongTriangles(buildings)).toBe(0)
    expect(corners(buildings, 'arcade')).toBe(4)
    expect(corners(buildings, 'joists')).toBeGreaterThanOrEqual(4)
    expect(count(boxes, 'sign')).toBe(4)
  })

  it('lets the motorcycle ride behind the columns, on the floor that you see', () => {
    const ride = buildRideData(city, [], [])
    const terrain = new CityTerrain(() => [ride])
    expect(terrain.footing(108, 60, 0.1)).toEqual({ height: LAYERS.pavement, on: 'pavement' })
    // Between two columns nothing blocks the way, but the column itself and the shops do.
    const [first, second] = layOutLots(city)[0]?.arcade?.columns ?? []
    const [ax, y] = first ?? [0, 0]
    const touch = (x: number, up: number): boolean =>
      terrain.touch(x, up, 0.3, 0.2, 1.5, x, 50) !== null
    expect(touch((ax + (second?.[0] ?? 0)) / 2, y)).toBe(false)
    expect(touch(ax + ARCADE.radius, y)).toBe(true)
    expect(touch(108, 61)).toBe(true)
  })

  it('stays a normal house when it is too low or away from the street', () => {
    const low = tile({ buildings: [{ ...house, height: 4.3 }], roads: [rashid] })
    const far = tile({
      buildings: [{ ...house, rings: [block(100, 90, 16, 18)] }],
      roads: [rashid],
    })
    for (const other of [low, far]) expect(layOutLots(other)[0]?.arcade).toBeNull()
  })
})

describe('houses behind a garden wall', () => {
  const plot = building([block(100, 55, 12, 20)], { style: 'villa' })
  const city = tile({ buildings: [plot], roads: [street()] })

  it('moves the house back and closes the plot with a wall and a gate', () => {
    const [lot] = layOutLots(city)
    const front = Math.min(...(lot?.building.rings[0] ?? []).filter((_, i) => i % 2 === 1))
    expect(front).toBeGreaterThanOrEqual(55 + YARD.shallowest)
    expect(front).toBeLessThanOrEqual(55 + YARD.deepest)
    const parts = lot?.yard?.parts ?? []
    expect(parts.filter(({ kind }) => kind === 'gate')).toHaveLength(1)
    // Along the street there is no gap that you could see but not ride through.
    const along = parts.filter(({ line }) => Math.abs(line.ay - line.by) < 0.01)
    expect(along.reduce((sum, { line }) => sum + line.length, 0)).toBeCloseTo(12)
    const { boxes, footprints } = buildTile(city)
    expect(count(boxes, 'gate')).toBeGreaterThan(0)
    expect(Math.min(...[...footprints.points].filter((_, i) => i % 2 === 1))).toBeCloseTo(front, 1)
  })

  it('stops the motorcycle at the wall and not at the house', () => {
    const ride = buildRideData(city, [], [])
    const terrain = new CityTerrain(() => [ride])
    expect(terrain.touch(106, 54.9, 0.3, 0.1, 1.5, 106, 50)).not.toBeNull()
    expect(terrain.touch(106, 54, 0.3, 0.1, 1.5, 106, 50)).toBeNull()
  })

  it('keeps the outline of houses that people drew, and of plots without room', () => {
    const drawn = { ...plot, source: 'traced' as const }
    const small = { ...plot, rings: [block(100, 55, 12, 10)] }
    for (const house of [drawn, small])
      expect(layOutLots(tile({ buildings: [house], roads: [street()] }))[0]).toEqual({
        ...{ building: house, arcade: null, yard: null },
      })
  })

  it('builds the same garden on every visit', () => {
    expect(layOutLots(city)).toEqual(layOutLots(city))
  })
})

describe('old quarters', () => {
  const row = Array.from({ length: 12 }, (_, i) =>
    building([block(20 + i * 8, 55, 8, 10)], { style: 'old' }),
  )

  it('gives many old houses a shanasheel', () => {
    const { buildings } = buildTile(tile({ buildings: row, roads: [street()] }))
    if (!buildings) throw new Error('nothing was built')
    expect(corners(buildings, 'shanasheel') / 12).toBeGreaterThan(3)
    expect(wrongTriangles(buildings)).toBe(0)
  })

  it('leaves it out where the house across the alley is too close', () => {
    const across = building([block(0, 40, 256, 13.4)], { kind: 'generic' })
    const behind = building([block(0, 65, 256, 20)], { kind: 'generic' })
    const beside = building([block(10, 55, 10, 10)], { kind: 'generic' })
    const far = building([block(116, 55, 10, 10)], { kind: 'generic' })
    const { buildings } = buildTile(tile({ buildings: [...row, across, behind, beside, far] }))
    expect(corners(buildings, 'shanasheel')).toBe(0)
  })
})

describe('shop signs', () => {
  it('fit on the sheet and use only Arabic letters', () => {
    expect(BADGE_TOP).toBeLessThan(SHEET.height)
    expect(SHEET.sign.width / SHEET.sign.height).toBeCloseTo(SIGN.shape)
    // گ and چ belong to Baghdadi words. Other Persian letters only look like Arabic ones and are typing mistakes.
    const allowed = /^[\u0621-\u063A\u0641-\u0652گچ ]+$/
    for (const text of [
      ...SIGNS.flatMap(({ name, line }) => [name, line]),
      ...BADGES,
      // The board of the station has an English half in the photos too.
      ...LETTERING.map(({ text }) => text).filter((text) => !text.startsWith('Iraqi Railways')),
    ])
      expect(text).toMatch(allowed)
    expect(new Set(SIGNS.map(({ name }) => name)).size).toBe(SIGNS.length)
  })

  it('sell books on Al-Mutanabbi Street and copper in Souq Al-Safafeer', () => {
    const all = (street: (typeof SHOP_STREETS)[number]): Set<string | undefined> =>
      new Set(Array.from({ length: 200 }, (_, i) => SIGNS[signPicture(street, i / 200)]?.name))
    expect(all('books')).toContain('مكتبة الحروف')
    expect(all('books')).not.toContain('أسواق النخلة')
    const copper = SIGNS.filter(({ trade }) => trade === 'copper').map(({ name }) => name)
    expect(all('copper')).toEqual(new Set(copper))
    expect(all('mixed').size + all('books').size + all('copper').size).toBe(SIGNS.length - 1)
    expect(BADGES[badgePicture('books', 0)]).toBe('كتب')
  })

  it('never give the real sign of مقهى الشابندر to an invented shop', () => {
    expect(SIGNS[SHABANDAR_SIGN]?.name).toBe('الشابندر')
    for (const street of SHOP_STREETS)
      for (let i = 0; i < 200; i++) expect(signPicture(street, i / 200)).not.toBe(SHABANDAR_SIGN)
  })
})
