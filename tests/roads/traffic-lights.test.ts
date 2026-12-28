import { it } from 'vitest'
import { expectGoodTraffic } from './watch-traffic.ts'

it('keeps driving at the four lights of ساحة الطيران', () =>
  expectGoodTraffic('ساحة الطيران', 360, 320))

it('drives through the quiet streets of حي القاهرة', () =>
  expectGoodTraffic('حي القاهرة', 1500, 5200))
