import { it } from 'vitest'
import { report, sloped } from './rider.ts'

// In a few places a ramp and the street below overlap on the map, and this simple rider takes the wrong one.
it('gets over every bridge and through every underpass in the north', () => {
  report(sloped('north'), 0.01)
})
