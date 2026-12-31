import { it } from 'vitest'
import { reportGaps } from './passage.ts'
import { sloped } from './rider.ts'

// The gate of a ministry. docs/phases/phase-6a.md lists it.
it('leaves the way free on every bridge in the south', () => {
  reportGaps(sloped('south'), 1)
})
