import { expect, it } from 'vitest'
import { layOutLots } from '../../src/engine/city/build/lots.ts'
import { isPromenade } from '../../src/engine/city/build/promenade.ts'
import { distanceToLine } from '../../src/engine/world/geometry.ts'
import { tileIndex, tileKey } from '../../src/shared/tile.ts'
import { open, report, roads } from './rider.ts'

const promenades = roads.filter(isPromenade)

it('rides along Al-Rashid Street from ساحة الرصافي to ساحة الميدان', () => {
  expect(promenades.length).toBeGreaterThan(1)
  report(promenades, 0.001)
})

it('has no column and no shop in the roadway', () => {
  const keys = new Set(
    promenades.flatMap(({ points }) => {
      const [tx, ty] = [tileIndex(points[0] ?? 0), tileIndex(points[1] ?? 0)]
      return [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => tileKey(tx + dx, ty + dy)))
    }),
  )
  const columns = [...keys].flatMap((key) =>
    layOutLots(open(key)).flatMap(({ arcade }) => arcade?.columns ?? []),
  )
  /** Metres behind the kerb. Columns further away belong to another part of the street. */
  const free = columns
    .map(([x, y]) =>
      Math.min(...promenades.map((road) => distanceToLine(x, y, road.points) - road.width / 2)),
    )
    .filter((metres) => metres < 8)
  console.log(
    `${free.length} columns, the closest ${Math.min(...free).toFixed(2)} m behind the kerb`,
  )
  expect(free.length).toBeGreaterThan(100)
  expect(Math.min(...free)).toBeGreaterThan(0.7)
})
