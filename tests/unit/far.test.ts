import { describe, expect, it } from 'vitest'
import {
  boxAround,
  CHUNK_SIZE,
  decodeFar,
  encodeFar,
  tileInChunk,
  TILES_PER_CHUNK,
  type FarBox,
  type FarChunk,
} from '../../src/shared/far.ts'

const box: FarBox = {
  x: -CHUNK_SIZE + 700.4,
  y: 2 * CHUNK_SIZE + 12.3,
  length: 24.6,
  depth: 9.8,
  turn: 1.2,
  height: 10.5,
  roof: 14,
  wall: 3,
}
const chunk = (boxes: readonly FarBox[], tile: number): FarChunk => ({
  cx: -1,
  cy: 2,
  tiles: Array.from({ length: TILES_PER_CHUNK ** 2 }, (_, i) => (i === tile ? boxes : [])),
})

describe('the far city', () => {
  it('gives back the same boxes in the same tile', () => {
    const back = decodeFar(encodeFar(chunk([box, { ...box, height: 3.5 }], 5)))
    expect([back.cx, back.cy, back.tiles[5]?.length, back.tiles[4]?.length]).toEqual([-1, 2, 2, 0])
    const found = back.tiles[5]?.[0]
    expect(found?.x).toBeCloseTo(box.x, 1)
    expect(found?.y).toBeCloseTo(box.y, 1)
    expect(found?.length).toBeCloseTo(box.length)
    expect(found?.turn).toBeCloseTo(box.turn, 1)
    expect(found).toMatchObject({ height: 11, roof: 14, wall: 3 })
  })

  it('keeps the full height of the tallest towers', () => {
    const back = decodeFar(
      encodeFar(
        chunk(
          [
            { ...box, height: 170 },
            { ...box, height: 205 },
          ],
          0,
        ),
      ),
    )
    expect(back.tiles[0]?.map((b) => b.height)).toEqual([170, 205])
  })

  it('refuses damaged data', () => {
    expect(() => decodeFar(encodeFar(chunk([box], 0)).slice(0, -1))).toThrow('wrong length')
  })

  it('finds the box around a turned house', () => {
    const [c, s] = [Math.cos(0.5), Math.sin(0.5)]
    const corners = [
      [-10, -4],
      [10, -4],
      [10, 4],
      [-10, 4],
    ].flatMap(([a = 0, b = 0]) => [100 + a * c - b * s, 50 + a * s + b * c])
    const found = boxAround(corners)
    expect(found.x).toBeCloseTo(100)
    expect(found.y).toBeCloseTo(50)
    expect(found.length).toBeCloseTo(20)
    expect(found.depth).toBeCloseTo(8)
    expect(found.turn).toBeCloseTo(0.5)
  })

  it('numbers tiles from the south-west, also west of the centre', () => {
    expect(tileInChunk(0, 0)).toBe(0)
    expect(tileInChunk(-1, -1)).toBe(TILES_PER_CHUNK ** 2 - 1)
    expect(tileInChunk(9, 1)).toBe(TILES_PER_CHUNK + 1)
  })
})
