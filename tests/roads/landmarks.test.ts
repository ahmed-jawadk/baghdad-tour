import { expect, it } from 'vitest'
import { distanceToLine } from '../../src/engine/world/geometry.ts'
import { landmarks, report, roads } from './rider.ts'

/** Metres around the middle of a place where its streets are tested. */
const AROUND = 160

it('leaves every street around the famous places free', () => {
  const beside = roads.filter((road) =>
    landmarks.some(({ x, y }) => distanceToLine(x, y, road.points) < AROUND),
  )
  expect(beside.length).toBeGreaterThan(50)
  report(beside, 0.02)
})
