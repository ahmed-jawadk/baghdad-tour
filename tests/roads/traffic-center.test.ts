import { it } from 'vitest'
import { expectGoodTraffic } from './watch-traffic.ts'

it('keeps driving around ساحة التحرير, with its lights and its underpass', () =>
  expectGoodTraffic('ساحة التحرير', 0, 0))
