import { BADGES, SIGNS } from '@/content/shop-signs.ts'

/**
 * All shop signs lie on one large picture, the sign sheet: long signs in rows at the top, small square ones below.
 * The painter and the shader both need these sizes, in pixels.
 */
export const SHEET = { size: 2048, sign: { width: 512, height: 100 }, badge: 256 } as const

export const SIGN_COLUMNS = SHEET.size / SHEET.sign.width
export const BADGE_COLUMNS = SHEET.size / SHEET.badge
export const BADGE_TOP = Math.ceil(SIGNS.length / SIGN_COLUMNS) * SHEET.sign.height

const lowest = BADGE_TOP + Math.ceil(BADGES.length / BADGE_COLUMNS) * SHEET.badge
if (lowest > SHEET.size)
  throw new Error(`The sign sheet is full: ${lowest} of ${SHEET.size} pixels`)
