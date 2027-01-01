import { describe, expect, it } from 'vitest'
import { toMiddle } from '../../data-pipeline/lib/middle.ts'
import { LAYERS } from '../../src/config/city.ts'
import { GOODS, tradeCode, TRADES } from '../../src/config/goods.ts'
import { PROMENADE } from '../../src/config/promenade.ts'
import { STALLS } from '../../src/config/street-life.ts'
import { SIGNS } from '../../src/content/shop-signs.ts'
import { FINISHES, NUMBERS_PER_BOX } from '../../src/engine/city/build/box-writer.ts'
import { Dresser } from '../../src/engine/city/build/dress.ts'
import { layOutLots, wallsBehindColumns } from '../../src/engine/city/build/lots.ts'
import { SURFACES, type MeshData, type Surface } from '../../src/engine/city/build/mesh-writer.ts'
import { wallBetween } from '../../src/engine/city/build/neighbours.ts'
import { layOutPromenades } from '../../src/engine/city/build/promenade.ts'
import {
  layOutProps,
  outlineOf,
  type Prop,
} from '../../src/engine/city/build/props/lay-out-props.ts'
import { packShop, SHOP_PACKING, shopsAlong } from '../../src/engine/city/build/shops.ts'
import { buildRide, buildTile } from '../../src/engine/city/build/tile-build.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { distanceToLine, insideRing } from '../../src/engine/world/geometry.ts'
import { NOTHING_PLANTED, type Building, type RoadPiece, type Tile } from '../../src/shared/tile.ts'
import { wrongTriangles } from './triangles.ts'

const block = (x: number, y: number, wide: number, deep: number): number[] => [
  ...[x, y, x + wide, y],
  ...[x + wide, y + deep, x, y + deep],
]
const road = (more: Partial<RoadPiece>): RoadPiece => ({
  ...{ kind: 'promenade', oneway: false, bridge: false, tunnel: false, link: false },
  ...{ restricted: false, shops: 'mixed', level: 0, width: PROMENADE.width, heights: null },
  name: { ar: 'شارع الرشيد', en: 'Rasheed Street' },
  points: [0, 128, 256, 128],
  ...more,
})
const house = (ring: number[], more: Partial<Building> = {}): Building => ({
  ...{ kind: 'generic', source: 'traced', style: 'arcade', height: 11.9, heightEstimated: true },
  landmark: false,
  ...{ name: null, rings: [ring] },
  ...more,
})
const MIDDLE = 128
/** Columns stand 6.6 m from the middle of the street, on both sides. An alley opens at x = 120 in the north. */
const north = [0, 1, 2, 3, 5, 6, 7].map((i) => house(block(i * 26 + 4, MIDDLE + 6.6, 26, 16)))
const south = Array.from({ length: 8 }, (_, i) => house(block(i * 26 + 4, MIDDLE - 22.6, 26, 16)))
const alley = road({
  kind: 'service',
  width: 3,
  shops: 'none',
  name: null,
  points: [121, 128, 121, 200],
})
const street: Tile = {
  ...{ tx: 0, ty: 0, areas: [], pavements: [], ...NOTHING_PLANTED, beyond: [] },
  buildings: [...north, ...south],
  roads: [road({}), alley],
  tracks: [[10, 128, 246, 128]],
}
const corners = (mesh: MeshData | null, surface: Surface): number =>
  [...(mesh?.colour ?? [])].filter((c, i) => i % 4 === 3 && SURFACES[c] === surface).length
const propsOf = (tile: Tile): Prop[] => {
  const lots = layOutLots(tile)
  return layOutProps(tile, lots, layOutPromenades(tile), new Dresser(tile, lots))
}

describe('the middle of a street', () => {
  const houses = [block(-20, 9, 240, 10), block(-20, -15, 240, 10)]

  it('lies halfway between the houses, and both ends stay where other streets join', () => {
    // The houses begin at 9 m on one side and at 5 m on the other, so the middle is 2 m to the left.
    const { points, between } = toMiddle([0, 0, 200, 0], houses)
    expect(between).toBeCloseTo(14)
    const at = (x: number): number =>
      points.find((_, i) => i % 2 === 1 && Math.abs((points[i - 1] ?? 0) - x) < 3) ?? NaN
    expect(at(100)).toBeCloseTo(2, 1)
    expect(points.slice(0, 2)).toEqual([0, 0])
    expect(points.slice(-2)).toEqual([200, 0])
  })

  it('has no bend that is too tight for a tram', () => {
    const { points } = toMiddle([0, 0, 100, 0, 200, 20], houses)
    /** Metres. City trams get around bends of about 20 to 25 m. */
    const tightest = 30
    for (let i = 0; i + 5 < points.length; i += 2) {
      const [ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0] = points.slice(i, i + 6)
      const turn = Math.atan2(cy - by, cx - bx) - Math.atan2(by - ay, bx - ax)
      const radius = Math.hypot(cx - bx, cy - by) / Math.max(1e-9, Math.abs(turn))
      expect(radius).toBeGreaterThan(tightest)
    }
  })

  it('stays as it is without houses', () => {
    expect(toMiddle([0, 0, 50, 0], []).points).toEqual([0, 0, 50, 0])
  })
})

describe('a promenade', () => {
  const built = buildTile(street)
  const terrain = new CityTerrain(() => [built.ride])

  it('is paved from house to house, with a track and every surface the right way up', () => {
    for (const surface of ['setts', 'slabs', 'rail', 'kerb'] as const)
      expect(corners(built.ground, surface)).toBeGreaterThan(0)
    if (!built.ground || !built.props || !built.buildings) throw new Error('nothing was built')
    for (const mesh of [built.ground, built.props, built.buildings])
      expect(wrongTriangles(mesh)).toBe(0)
  })

  it('has one even floor from the kerb to the shops, and it opens for an alley', () => {
    const on = (x: number, y: number) => terrain.footing(x, y, 0.1).on
    expect(on(60, MIDDLE)).toBe('road')
    for (const away of [5.4, 7, 9]) {
      expect(terrain.footing(60, MIDDLE + away, 0.1).height).toBeCloseTo(LAYERS.pavement)
      expect(terrain.footing(60, MIDDLE - away, 0.1).height).toBeCloseTo(LAYERS.pavement)
    }
    expect(terrain.footing(121, MIDDLE + 6.5, 0.1).height).toBeLessThan(LAYERS.pavement)
  })

  it('leaves the whole street free for riding', () => {
    for (let x = 6; x < 212; x += 2)
      for (const side of [-1, 0, 1])
        expect(terrain.touch(x, MIDDLE + side * 4.4, 0.36, 0.2, 1.6, x, MIDDLE)).toBeNull()
  })

  it('puts nothing into a column, a house or the alley', () => {
    const lots = layOutLots(street)
    const props = propsOf(street)
    expect(new Set(props.map(({ kind }) => kind)).size).toBeGreaterThan(6)
    for (const prop of props) {
      const ring = outlineOf(prop)
      for (const { arcade } of lots) {
        for (const [x, y] of arcade?.columns ?? []) expect(insideRing(x, y, ring)).toBe(false)
        for (let i = 0; i < ring.length; i += 2)
          expect(insideRing(ring[i] ?? 0, ring[i + 1] ?? 0, arcade?.ground ?? [])).toBe(false)
      }
      expect(distanceToLine(prop.x, prop.y, alley.points)).toBeGreaterThan(1.5)
    }
  })

  it('puts goods only in front of open shops that sell them', () => {
    const lots = layOutLots(street)
    const dresser = new Dresser(street, lots)
    const shops = lots.flatMap(({ arcade }) =>
      arcade
        ? wallsBehindColumns(arcade).flatMap(({ wall, shops: open }) =>
            open
              ? shopsAlong(wall, 'mixed', dresser.isRestored(wall)).map((shop) => ({ wall, shop }))
              : [],
          )
        : [],
    )
    const goods = propsOf(street).filter(
      ({ kind }) => !['planter', 'bench', 'bin', 'tea'].includes(kind),
    )
    expect(goods.length).toBeGreaterThan(5)
    for (const { x, y, trade } of goods) {
      const behind = shops.find(({ wall, shop }) => {
        const along =
          ((x - wall.ax) * (wall.bx - wall.ax) + (y - wall.ay) * (wall.by - wall.ay)) / wall.length
        const away = (x - wall.ax) * wall.out[0] + (y - wall.ay) * wall.out[1]
        return along >= shop.from && along <= shop.to && away > 0 && away < 3
      })
      expect(behind?.shop).toMatchObject({ open: true, trade })
    }
  })

  it('is the same for the picture and for the motorcycle', () => {
    const ride = buildRide(street)
    expect(ride.walls.items).toEqual(built.ride.walls.items)
    for (const { x, y, kind } of propsOf(street))
      if (kind === 'bench')
        expect(terrain.touch(x, y - 0.1, 0.4, 0.2, 1.5, x, MIDDLE)).not.toBeNull()
  })

  it('hangs lamps between the houses', () => {
    expect(corners(built.props, 'glow')).toBeGreaterThan(0)
    const empty = buildTile({ ...street, buildings: [] })
    expect(corners(empty.props, 'glow')).toBe(0)
  })
})

describe('shops', () => {
  const wall = wallBetween(40, 10, 0, 10)

  it('sell what their sign says', () => {
    const shops = shopsAlong(wall, 'mixed', true)
    expect(shops).toHaveLength(10)
    for (const { picture, trade } of shops) expect(SIGNS[picture]?.trade).toBe(trade)
    expect(shopsAlong(wall, 'mixed', true)).toEqual(shops)
    for (const { trade } of shopsAlong(wall, 'books', false)) expect(trade).toBe('books')
  })

  it('tell the shader their trade and the height of the house in one number', () => {
    for (const trade of TRADES) {
      const shop = { from: 0, to: 4, picture: 0, trade, open: true }
      const packed = Math.fround(packShop(shop, 11.9, { covered: true, restored: true }))
      const whole = Math.floor(packed / SHOP_PACKING.code)
      expect(whole % SHOP_PACKING.covered).toBe(tradeCode(trade))
      expect(whole).toBeGreaterThanOrEqual(SHOP_PACKING.covered)
      expect(packed - whole * SHOP_PACKING.code).toBeCloseTo(11.9, 1)
    }
  })

  it('use every trade that has goods', () => {
    expect(new Set(SIGNS.map(({ trade }) => trade))).toEqual(new Set(Object.keys(GOODS)))
  })
})

describe('Al-Mutanabbi Street', () => {
  const books = road({ kind: 'pedestrian', width: 6, shops: 'books' })
  const shops = [1, -1].flatMap((side) =>
    Array.from({ length: 8 }, (_, i) =>
      house(block(i * 26 + 4, side > 0 ? MIDDLE + 4.4 : MIDDLE - 20.4, 26, 16), { style: 'old' }),
    ),
  )
  const tile: Tile = { ...street, buildings: shops, roads: [books], tracks: [] }

  it('is full of books, with room for people in the middle', () => {
    const props = propsOf(tile)
    expect(props.filter(({ kind }) => kind === 'books').length).toBeGreaterThan(15)
    for (const prop of props) {
      const ring = outlineOf(prop)
      for (let i = 0; i < ring.length; i += 2)
        expect(Math.abs((ring[i + 1] ?? 0) - MIDDLE)).toBeGreaterThanOrEqual(STALLS.free / 2 - 0.01)
    }
    const { fine } = buildTile(tile)
    const covers = Array.from(
      { length: fine.length / NUMBERS_PER_BOX },
      (_, i) => fine[i * NUMBERS_PER_BOX + 8],
    ).filter((code) => code === FINISHES.indexOf('book'))
    expect(covers.length).toBeGreaterThan(500)
  })

  it('leaves normal streets as they are', () => {
    const normal = { ...tile, roads: [road({ kind: 'street', width: 6 })] }
    expect(propsOf(normal)).toEqual([])
    expect(buildTile(normal).props).toBeNull()
  })
})
