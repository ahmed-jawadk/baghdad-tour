import { describe, expect, it } from 'vitest'
import {
  lonLatToUtm,
  lonLatToWorld,
  ORIGIN_LON_LAT,
  utmToLonLat,
  worldToLonLat,
} from '../../src/shared/geo.ts'

describe('projection', () => {
  it('puts Tahrir Square at the origin', () => {
    const { x, y } = lonLatToWorld(ORIGIN_LON_LAT)
    expect(Math.hypot(x, y)).toBeLessThan(1)
  })

  it('agrees with the PROJ library, which DuckDB uses, to a millimetre', () => {
    // Value from: ST_Transform(ST_Point(44.3882, 33.3404), 'EPSG:4326', 'EPSG:32638')
    const { x, y } = lonLatToWorld({ lon: 44.3882, lat: 33.3404 })
    expect(x).toBeCloseTo(-1899.767552528705, 3)
    expect(y).toBeCloseTo(1407.8146297391504, 3)
  })

  it('has the central meridian at 500 km', () => {
    expect(lonLatToUtm({ lon: 45, lat: 33 }).x).toBeCloseTo(500000, 6)
  })

  it.each([
    [44.18, 33.13],
    [44.62, 33.48],
    [44.3953, 33.3805],
  ])('returns to the same place: %f, %f', (lon, lat) => {
    const back = worldToLonLat(lonLatToWorld({ lon, lat }))
    expect(back.lon).toBeCloseTo(lon, 7)
    expect(back.lat).toBeCloseTo(lat, 7)
    expect(utmToLonLat(lonLatToUtm({ lon, lat })).lat).toBeCloseTo(lat, 7)
  })
})
