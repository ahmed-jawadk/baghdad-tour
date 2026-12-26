import { readFileSync } from 'node:fs'
import { FILES } from '../config.ts'

export interface Municipality {
  readonly id: string
  readonly side: 'rusafa' | 'karkh'
  readonly ar: string
  readonly en: string
  /** Neighbourhood name to its mahalla numbers. */
  readonly hoods: Readonly<Record<string, readonly number[]>>
}

interface MunicipalityFile {
  readonly municipalities: readonly Municipality[]
  readonly officialMap: { readonly hoods: Readonly<Record<string, string>> }
}

const load = (): MunicipalityFile =>
  JSON.parse(readFileSync(FILES.municipalities, 'utf8')) as MunicipalityFile

export const loadMunicipalities = (): readonly Municipality[] => load().municipalities

/** Neighbourhoods missing in the published list, read from the map of Amanat Baghdad. Name to municipality. */
export const loadOfficialMap = (): ReadonlyMap<string, string> =>
  new Map(Object.entries(load().officialMap.hoods))

/** Makes spelling variants of the same Arabic name equal. */
export function normaliseArabic(name: string): string {
  return name
    .replace(/[إأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىی]/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/^حي /, '')
    .replace(/^ال/, '')
    .replace(/\s+/g, '')
}

/**
 * Finds the municipality of a mahalla number.
 * The published lists miss a few numbers. Those follow the same pattern as their neighbours (for example odd or even), so we use that.
 */
export function municipalityOfMahalla(
  mahalla: number,
  municipalities: readonly Municipality[],
): string | null {
  const listed = municipalities.find((m) =>
    Object.values(m.hoods).some((numbers) => numbers.includes(mahalla)),
  )
  if (listed) return listed.id
  const odd = mahalla % 2 === 1
  if (mahalla >= 511 && mahalla <= 599) return odd ? 'sadr-1' : 'sadr-2'
  if (mahalla >= 700 && mahalla <= 799) return odd ? 'new-baghdad' : 'ghadeer'
  if (mahalla >= 800 && mahalla <= 899) return odd ? 'rashid' : 'dora'
  if (mahalla >= 900 && mahalla <= 999) return 'karrada'
  if (mahalla >= 600 && mahalla <= 699) return 'mansour'
  return null
}
