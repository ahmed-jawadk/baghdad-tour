/**
 * Map projection: turns latitude and longitude into flat metres.
 *
 * We use UTM zone 38N, the standard metre grid for this part of Iraq (Krüger series, accurate to about a millimetre here).
 * The world origin is Tahrir Square. x grows to the east and y grows to the north.
 */
export interface LonLat {
  readonly lon: number
  readonly lat: number
}

export interface Point {
  readonly x: number
  readonly y: number
}

/** Centre of Tahrir Square (OpenStreetMap node 7894353482). */
export const ORIGIN_LON_LAT: LonLat = { lon: 44.4087, lat: 33.3278 }
export const UTM_EPSG = 'EPSG:32638'

const EQUATOR_RADIUS = 6378137
const FLATTENING = 1 / 298.257223563
const SCALE = 0.9996
const FALSE_EASTING = 500000
const CENTRAL_MERIDIAN = 45

const n = FLATTENING / (2 - FLATTENING)
const RECTIFYING_RADIUS = (EQUATOR_RADIUS / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64)
const ALPHA = [
  n / 2 - (2 / 3) * n ** 2 + (5 / 16) * n ** 3,
  (13 / 48) * n ** 2 - (3 / 5) * n ** 3,
  (61 / 240) * n ** 3,
]
const BETA = [
  n / 2 - (2 / 3) * n ** 2 + (37 / 96) * n ** 3,
  (1 / 48) * n ** 2 + (1 / 15) * n ** 3,
  (17 / 480) * n ** 3,
]
const DELTA = [
  2 * n - (2 / 3) * n ** 2 - 2 * n ** 3,
  (7 / 3) * n ** 2 - (8 / 5) * n ** 3,
  (56 / 15) * n ** 3,
]

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180
const toDegrees = (radians: number): number => (radians * 180) / Math.PI

export function lonLatToUtm({ lon, lat }: LonLat): Point {
  const phi = toRadians(lat)
  const lambda = toRadians(lon - CENTRAL_MERIDIAN)
  const k = (2 * Math.sqrt(n)) / (1 + n)
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - k * Math.atanh(k * Math.sin(phi)))
  const xi = Math.atan2(t, Math.cos(lambda))
  const eta = Math.atanh(Math.sin(lambda) / Math.sqrt(1 + t * t))
  let northing = xi
  let easting = eta
  ALPHA.forEach((a, i) => {
    const j = 2 * (i + 1)
    northing += a * Math.sin(j * xi) * Math.cosh(j * eta)
    easting += a * Math.cos(j * xi) * Math.sinh(j * eta)
  })
  return {
    x: FALSE_EASTING + SCALE * RECTIFYING_RADIUS * easting,
    y: SCALE * RECTIFYING_RADIUS * northing,
  }
}

export function utmToLonLat({ x, y }: Point): LonLat {
  const xi = y / (SCALE * RECTIFYING_RADIUS)
  const eta = (x - FALSE_EASTING) / (SCALE * RECTIFYING_RADIUS)
  let xiPrime = xi
  let etaPrime = eta
  BETA.forEach((b, i) => {
    const j = 2 * (i + 1)
    xiPrime -= b * Math.sin(j * xi) * Math.cosh(j * eta)
    etaPrime -= b * Math.cos(j * xi) * Math.sinh(j * eta)
  })
  const chi = Math.asin(Math.sin(xiPrime) / Math.cosh(etaPrime))
  const phi = DELTA.reduce((sum, d, i) => sum + d * Math.sin(2 * (i + 1) * chi), chi)
  return {
    lon: CENTRAL_MERIDIAN + toDegrees(Math.atan2(Math.sinh(etaPrime), Math.cos(xiPrime))),
    lat: toDegrees(phi),
  }
}

/** The origin in whole UTM metres, so every tool agrees on it exactly. */
const originUtm = lonLatToUtm(ORIGIN_LON_LAT)
export const ORIGIN_UTM: Point = { x: Math.round(originUtm.x), y: Math.round(originUtm.y) }

export function lonLatToWorld(position: LonLat): Point {
  const utm = lonLatToUtm(position)
  return { x: utm.x - ORIGIN_UTM.x, y: utm.y - ORIGIN_UTM.y }
}

export function worldToLonLat(point: Point): LonLat {
  return utmToLonLat({ x: point.x + ORIGIN_UTM.x, y: point.y + ORIGIN_UTM.y })
}
