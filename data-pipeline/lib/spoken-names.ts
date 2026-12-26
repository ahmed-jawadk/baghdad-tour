import { HIDDEN_NAME } from './names.ts'

/** What the map says about one street. */
export interface StreetNames {
  /** The name we would show. Empty when it has none, or one that we never show. */
  readonly ar: string
  /** All second names, divided by semicolons, as mappers write them. */
  readonly second: string
  readonly secondEn: string
}

/** A decision about one official name. The owner sets `use`. */
export interface SpokenName {
  readonly official: string
  readonly spoken: string
  readonly use: boolean
}

export interface SpokenNameList {
  /** Second names that never replace a street number, for example the name of a business. */
  readonly never: readonly string[]
  readonly names: readonly SpokenName[]
}

const STREET_NUMBER = /^\d{3}\s*-\s*\d+$/
const ARABIC_WORD = /[\u0621-\u064Aچگ]{3}/
const DIGIT = /[0-9\u0660-\u0669]/
const hidden = new RegExp(HIDDEN_NAME)

const parts = (names: string): string[] =>
  names
    .split(';')
    .map((name) => name.replaceAll('ک', 'ك').replaceAll('ی', 'ي').trim())
    .filter((name) => name !== '')

/**
 * The name that people use for a street, or null to keep the one it has.
 *
 * A second name on the map is often older, rarer or belongs to one part only: for شارع حيفا it is شارع الاذاعة والتلفزيون.
 * So it replaces a proper name only when the list says so. A bare number loses nothing.
 */
export function chooseSpokenName(
  { ar, second, secondEn }: StreetNames,
  { never, names }: SpokenNameList,
): { readonly ar: string; readonly en: string | null } | null {
  const usable = parts(second).filter(
    (name) => ARABIC_WORD.test(name) && !DIGIT.test(name) && !hidden.test(name),
  )
  const spoken =
    ar === '' || STREET_NUMBER.test(ar)
      ? usable.find((name) => !never.includes(name))
      : names.find((n) => n.use && n.official === ar && usable.includes(n.spoken))?.spoken
  if (!spoken) return null
  const en = parts(secondEn).find((name) => /[a-z]{3}/i.test(name) && !hidden.test(name))
  return { ar: spoken, en: en ?? null }
}
