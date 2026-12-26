import { it } from 'vitest'
import { ROAD_RANK } from '../../src/config/city.ts'
import { seededRandom } from '../../src/shared/random.ts'
import { report, roads } from './rider.ts'

it('is not blocked on normal streets', () => {
  const random = seededRandom(7)
  report(
    roads.filter((road) => !road.heights && ROAD_RANK[road.kind] >= 2 && random() < 0.025),
    0.005,
  )
})
