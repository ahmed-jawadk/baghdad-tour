/** Which drawing shows a vehicle. Separate from the models, because those are only needed in the worker. */
import type { FleetKind } from '@/config/traffic.ts'

/** Variants of the drawing that all minibuses share. */
export const MINIBUS = { besta: 0, pregio: 1, hiace: 2 } as const

export type ModelName = Exclude<FleetKind, 'kia' | 'hiace'> | 'minibus'

export interface DrawnAs {
  readonly model: ModelName
  /** Every vehicle gets one of these. */
  readonly variants: readonly number[]
}

export const drawnAs = (kind: FleetKind): DrawnAs => {
  if (kind === 'kia') return { model: 'minibus', variants: [MINIBUS.besta, MINIBUS.pregio] }
  if (kind === 'hiace') return { model: 'minibus', variants: [MINIBUS.hiace] }
  return { model: kind, variants: [0, 1] }
}
