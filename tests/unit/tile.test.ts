import { describe, expect, it } from 'vitest'
import {
  decodeTile,
  encodeTile,
  NOTHING_PLANTED,
  TILE_SIZE,
  type Tile,
} from '../../src/shared/tile.ts'

const tahrir = { ar: 'ساحة التحرير', en: 'Tahrir Square' }
const tile: Tile = {
  tx: -8,
  ty: 5,
  roads: [
    {
      kind: 'primary',
      oneway: true,
      bridge: false,
      tunnel: true,
      link: false,
      restricted: false,
      shops: 'copper',
      finish: 'waves',
      level: -1,
      width: 10.5,
      name: tahrir,
      points: [-2048, 1280, -2000.05, 1300.5, -1792, 1536],
      heights: [0, -2.35, -5.5],
    },
    {
      kind: 'path',
      oneway: false,
      bridge: true,
      tunnel: false,
      link: true,
      restricted: true,
      shops: 'none',
      level: 2,
      width: 2,
      name: null,
      points: [-1900, 1400, -1899.95, 1400],
      heights: null,
    },
  ],
  areas: [
    {
      kind: 'park',
      name: { ar: 'حديقة الأمة', en: '' },
      rings: [
        [-2000, 1300, -1900, 1300, -1900, 1400],
        [-1950, 1310, -1940, 1310, -1940, 1320],
      ],
    },
  ],
  buildings: [
    {
      kind: 'house',
      source: 'plot',
      style: 'villa',
      height: 7.7,
      heightEstimated: true,
      landmark: false,
      name: null,
      rings: [[-2010.5, 1290.25, -2000, 1290, -2000, 1300]],
    },
    {
      kind: 'civic',
      source: 'traced',
      style: 'old',
      height: 171.9,
      heightEstimated: false,
      landmark: true,
      name: tahrir,
      rings: [[-1800, 1500, -1790, 1500, -1790, 1540]],
      parts: [
        { foot: 0, top: 12.5, rings: [[-1800, 1500, -1790, 1500, -1790, 1540]] },
        { foot: 12.5, top: 171.9, rings: [[-1795, 1505, -1791, 1505, -1791, 1520]] },
      ],
    },
  ],
  pavements: [[[-1850, 1400, -1848, 1400, -1848, 1450]]],
  medians: [[[-1900, 1400, -1880, 1400, -1880, 1403]]],
  fences: [[-2040, 1290, -2030.5, 1290, -2030.5, 1310]],
  trees: { palms: [-1890, 1401.5, -1882.05, 1401.5], leafy: [-2000, 1500] },
  lamps: [
    { x: -1895, y: 1401, height: 9, turn: Math.PI / 2, double: true },
    { x: -1801.5, y: 1290, height: 3.6, turn: 0, double: false },
  ],
  beyond: [
    {
      ...{ kind: 'street', oneway: false, bridge: false, tunnel: false, link: false },
      ...{ restricted: false, shops: 'mixed', level: 0, width: 6, name: null },
      points: [-1785, 1400, -1780, 1450.05],
      heights: [0.5, 1.25],
    },
  ],
  tracks: [[-1790, 1410, -1780.05, 1420]],
}

describe('tile format', () => {
  it('gives back exactly what went in', () => {
    expect(decodeTile(encodeTile(tile))).toEqual(tile)
  })

  it('handles an empty tile far from the centre', () => {
    const empty: Tile = {
      tx: -83,
      ty: 53,
      roads: [],
      areas: [],
      buildings: [],
      pavements: [],
      ...NOTHING_PLANTED,
      beyond: [],
      tracks: [],
    }
    expect(decodeTile(encodeTile(empty))).toEqual(empty)
  })

  it('stores each name once', () => {
    const [road] = tile.roads
    if (!road) throw new Error('missing road')
    const one = encodeTile({ ...tile, roads: [road] }).length
    const two = encodeTile({ ...tile, roads: [road, road] }).length
    expect(two - one).toBeLessThan(25)
  })

  it('refuses damaged data', () => {
    const bytes = encodeTile(tile)
    expect(() => decodeTile(bytes.slice(0, -3))).toThrow()
    expect(() => decodeTile(new Uint8Array([99, 0, 0]))).toThrow('not supported')
  })

  it('keeps points on a tile border exactly on it', () => {
    const [road] = decodeTile(encodeTile(tile)).roads
    expect((road?.points[0] ?? 1) % TILE_SIZE).toBe(-0)
  })
})
