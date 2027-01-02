import { BADGES, LETTERING, SIGNS } from '@/content/shop-signs.ts'
import type { VehicleSign } from '@/content/vehicle-signs.ts'

/**
 * All shop signs lie on one large picture, the sign sheet: long signs in rows at the top, small square ones below.
 * The painter and the shader both need these sizes, in pixels.
 */
export const SHEET = {
  ...{ width: 2048, height: 2432 },
  ...{ sign: { width: 512, height: 96 }, badge: 256 },
} as const

export const SIGN_COLUMNS = SHEET.width / SHEET.sign.width
export const BADGE_COLUMNS = SHEET.width / SHEET.badge
export const BADGE_TOP =
  Math.ceil((SIGNS.length + LETTERING.length) / SIGN_COLUMNS) * SHEET.sign.height

/** The strip at the bottom holds what is written on the tram and the buses. */
const VEHICLE_TOP = BADGE_TOP + Math.ceil(BADGES.length / BADGE_COLUMNS) * SHEET.badge
const VEHICLE_HEIGHT = 96
const VEHICLE_WIDTHS: Readonly<Record<VehicleSign, number>> = {
  tram: 340,
  line: 110,
  maidan: 200,
  rusafi: 200,
  company: 760,
  muadham: 200,
  tahrir: 220,
}

export interface SheetPlace {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** Where each of them lies on the sheet, in pixels. */
export const VEHICLE_PLACES = ((): Readonly<Record<VehicleSign, SheetPlace>> => {
  let left = 0
  const places = Object.entries(VEHICLE_WIDTHS).map(([name, width]) => {
    const place = { left, top: VEHICLE_TOP, width, height: VEHICLE_HEIGHT }
    left += width
    return [name, place] as const
  })
  if (left > SHEET.width) throw new Error(`The strip for vehicles is full: ${left} pixels`)
  return Object.fromEntries(places) as Record<VehicleSign, SheetPlace>
})()

const lowest = VEHICLE_TOP + VEHICLE_HEIGHT
if (lowest > SHEET.height)
  throw new Error(`The sign sheet is full: ${lowest} of ${SHEET.height} pixels`)
