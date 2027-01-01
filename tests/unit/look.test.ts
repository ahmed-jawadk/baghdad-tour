import { describe, expect, it } from 'vitest'
import { FabricGrid } from '../../data-pipeline/lib/fabric.ts'
import { HIDDEN_NAME } from '../../data-pipeline/lib/names.ts'
import { findPlain } from '../../src/engine/world/plain-buildings.ts'
import { PictureStore } from '../../src/engine/map/pictures.ts'
import { plantTrees } from '../../src/engine/world/planting.ts'
import { distanceToLine } from '../../src/engine/world/geometry.ts'
import {
  NOTHING_PLANTED,
  type Building,
  type BuildingKind,
  type RoadPiece,
  type Tile,
} from '../../src/shared/tile.ts'
import { FABRIC_FULL } from '../../src/shared/world.ts'

const box = (x: number, y: number, width: number, height = width): number[] => [
  ...[x, y, x + width, y],
  ...[x + width, y + height, x, y + height],
]
const building = (rings: number[][], kind: BuildingKind = 'house'): Building => ({
  kind,
  source: 'plot',
  style: 'modern',
  height: 7,
  heightEstimated: true,
  landmark: false,
  name: null,
  rings,
})

describe('the city from very high', () => {
  const at = (grid: FabricGrid, column: number, row: number): number =>
    grid.bytes()[row * grid.layout.columns + column] ?? -1

  it('knows how much of every square is built, with north at the top', () => {
    const grid = new FabricGrid([{ tx: 0, ty: 0 }])
    expect(grid.layout).toMatchObject({ west: 0, north: 256, columns: 16, rows: 16 })
    grid.add(building([box(0, 240, 16)]))
    grid.add(building([box(32, 0, 8, 16)]))
    expect(at(grid, 0, 0)).toBe(FABRIC_FULL)
    expect(at(grid, 2, 15)).toBe(FABRIC_FULL / 2)
    expect(at(grid, 5, 5)).toBe(0)
  })

  it('leaves courtyards open', () => {
    const grid = new FabricGrid([{ tx: 0, ty: 0 }])
    grid.add(building([box(0, 0, 48), box(16, 16, 16)]))
    expect(at(grid, 1, 14)).toBe(0)
    expect(at(grid, 0, 14)).toBe(FABRIC_FULL)
  })
})

describe('trees', () => {
  const road: RoadPiece = {
    kind: 'path',
    oneway: false,
    bridge: false,
    tunnel: false,
    link: false,
    restricted: false,
    shops: 'none',
    level: 0,
    width: 4,
    name: null,
    points: [0, 50, 100, 50],
    heights: null,
  }
  const tile = (kind: 'park' | 'water'): Tile => ({
    tx: 0,
    ty: 0,
    roads: [road],
    buildings: [building([box(20, 60, 30)])],
    areas: [{ kind, name: null, rings: [box(0, 0, 100)] }],
    pavements: [],
    ...NOTHING_PLANTED,
    beyond: [],
    tracks: [],
  })

  it('stand in parks, but not on paths, on buildings or in water', () => {
    const trees = plantTrees(tile('park'))
    expect(trees.length).toBeGreaterThan(30)
    for (const { x, y } of trees) {
      expect(distanceToLine(x, y, road.points)).toBeGreaterThan(2)
      expect(x > 20 && x < 50 && y > 60 && y < 90).toBe(false)
    }
    expect(plantTrees(tile('water'))).toEqual([])
  })

  it('leave lakes and squares inside a park free', () => {
    const park = tile('park')
    const [lake, square] = [box(0, 0, 40), box(60, 0, 40)]
    const trees = plantTrees({
      ...park,
      areas: [
        ...park.areas,
        { kind: 'water', name: null, rings: [lake] },
        { kind: 'plaza', name: null, rings: [square] },
      ],
    })
    expect(trees.length).toBeGreaterThan(10)
    expect(trees.filter(({ x, y }) => y < 40 && (x < 40 || x > 60))).toEqual([])
  })

  it('are always in the same place', () => {
    expect(plantTrees(tile('park'))).toEqual(plantTrees(tile('park')))
  })
})

describe('respect and names', () => {
  it('keeps shrines, their walls and the buildings inside them plain', () => {
    const walls = building([box(0, 0, 100), box(5, 5, 90)], 'generic')
    const shrine = building([box(40, 40, 20)], 'worship')
    const inside = building([box(10, 10, 10)], 'generic')
    const house = building([box(200, 0, 10)])
    expect([...findPlain([walls, shrine, inside, house])]).toEqual([walls, shrine, inside])
  })

  it('hides names of the former regime, but not ordinary words that look alike', () => {
    const hidden = new RegExp(HIDDEN_NAME)
    expect(hidden.test('اعدادية البعث للبنات')).toBe(true)
    expect(hidden.test('المجمع التربوي | دائرة البعثات')).toBe(false)
  })
})

describe('painted pictures', () => {
  it('are sharp enough for the zoom, but never larger than the biggest step', () => {
    expect([0.33, 0.6, 1.9, 3.8, 5.4].map((scale) => PictureStore.levelFor(scale))).toEqual([
      0.5, 0.5, 2, 4, 4,
    ])
  })
})
