import type { PlaceName } from '@/shared/tile.ts'

export interface RadioStation {
  /** Its number in the directory of Radio Browser, which knows where the station sends from today. */
  readonly id: string
  readonly name: PlaceName
  /** Plays the Quran, so the street becomes quieter. */
  readonly quran?: true
}

/**
 * The stations of the radio, in the order of the dial. Chosen by hand, because the directory also lists stations of
 * parties. The Quran stands together at the end, so nobody lands on it between two songs. Every station here has its own
 * website. See docs/research/radio.md.
 */
export const RADIO_STATIONS: readonly RadioStation[] = [
  {
    id: 'bc1e8eb3-a94e-48d7-892a-e790a1599b60',
    name: { ar: 'سومر أف أم', en: 'Sumer FM' },
  },
  {
    id: 'd39f1673-199a-416c-9882-8e15a3ac068a',
    name: { ar: 'راديو هوا دجلة', en: 'Hawa Dijlah' },
  },
  {
    id: '0cb24613-f3ba-41d6-9410-b3aaaa49c3f9',
    name: { ar: 'راديو الرشيد', en: 'Al Rasheed FM' },
  },
  {
    id: '6879c43c-860e-404d-aa97-dc3590d00dee',
    name: { ar: 'M Radio', en: 'M Radio' },
  },
  {
    id: 'cd5a924a-29a6-4114-84ef-8effa816cfa7',
    name: { ar: 'المستقبل FM', en: 'Mustaqbal FM' },
  },
  {
    id: 'fa5ae1db-2562-433b-9bcb-10a4165b5a89',
    name: { ar: 'راديو شفق', en: 'Shafaq Radio' },
  },
  {
    id: '274c00f6-c79b-4730-9ed9-d23f1739e8ed',
    name: { ar: 'Babylon FM', en: 'Babylon FM' },
  },
  {
    id: '5fbef188-0491-4e12-9741-4434789ed2af',
    name: { ar: 'قرآن أوّاب', en: 'Awwab Quran' },
    quran: true,
  },
  {
    id: '731ad614-7e7c-46ef-b93a-b88077fac0db',
    name: { ar: 'قرآن أوّاب زمان', en: 'Awwab Classic' },
    quran: true,
  },
]
