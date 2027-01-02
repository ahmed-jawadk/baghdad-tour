import type { VehicleSign } from '@/content/vehicle-signs.ts'
import { SHEET, VEHICLE_PLACES } from '@/engine/city/look/sign-layout.ts'

/** Where a text lies on the sign sheet: left, top, width and height, from 0 to 1. */
export function placeOnSheet(sign: VehicleSign): readonly [number, number, number, number] {
  const { left, top, width, height } = VEHICLE_PLACES[sign]
  return [left / SHEET.width, top / SHEET.height, width / SHEET.width, height / SHEET.height]
}
