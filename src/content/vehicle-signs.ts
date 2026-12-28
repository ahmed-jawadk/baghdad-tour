import type { SignHand } from './shop-signs.ts'

/**
 * What is written on the tram and on the buses. All of it is real and read from photos and news, see
 * docs/research/traffic.md.
 */
export const VEHICLE_SIGNS = {
  tram: { text: 'ترام الرشيد', hand: 'ruqaa' },
  line: { text: '11', hand: 'bold' },
  maidan: { text: 'الميدان', hand: 'bold' },
  rusafi: { text: 'الرصافي', hand: 'bold' },
  company: { text: 'الشركة العامة لنقل المسافرين والوفود', hand: 'plain' },
  muadham: { text: 'باب المعظم', hand: 'plain' },
  tahrir: { text: 'ساحة التحرير', hand: 'plain' },
} as const satisfies Readonly<Record<string, { readonly text: string; readonly hand: SignHand }>>

export type VehicleSign = keyof typeof VEHICLE_SIGNS
