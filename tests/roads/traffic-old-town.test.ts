import { it } from 'vitest'
import { expectGoodTraffic } from './watch-traffic.ts'

it('keeps driving around شارع الرشيد', () => expectGoodTraffic('شارع الرشيد', -1830, 1660))
