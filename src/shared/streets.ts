import type { PlaceName } from './tile.ts'

export type Language = 'ar' | 'en'

const CODE = /^(\d{3})\s*-\s*(\d+)$/

/** Small Baghdad streets have an address code instead of a name: mahalla, then street. */
export function parseStreetCode(name: PlaceName): { mahalla: string; street: string } | null {
  const match = CODE.exec(name.ar)
  return match ? { mahalla: match[1] ?? '', street: match[2] ?? '' } : null
}

export function formatName(name: PlaceName, language: Language): string {
  const code = parseStreetCode(name)
  if (code) {
    return language === 'ar'
      ? `محلة ${code.mahalla}، شارع ${code.street}`
      : `Mahalla ${code.mahalla}, Street ${code.street}`
  }
  return language === 'ar' ? name.ar || name.en : name.en || name.ar
}
