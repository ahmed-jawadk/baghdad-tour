import { it } from 'vitest'
import { reportGaps } from './passage.ts'
import { sloped } from './rider.ts'

// Driveways into a tunnel, and a side street that ends beside a ramp. docs/phases/phase-6a.md lists them.
it('leaves the way free on every bridge in the north', () => {
  reportGaps(sloped('north'), 6)
})
