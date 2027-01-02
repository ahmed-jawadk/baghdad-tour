/** Builds every vehicle twice: as it looks beside you, and a simple one for far away. Runs in a worker. */
import { bus, doubleDecker } from './buses.ts'
import type { ModelName } from './drawn-as.ts'
import { minibus } from './minibus/minibus.ts'
import { trafficLight } from './traffic-light.ts'
import { tram } from './tram.ts'
import { tuktuk } from './tuktuk.ts'
import { bicycle, handcart, motorcycle } from './two-wheelers.ts'
import type { ModelData } from './vehicle-writer.ts'

export interface FleetModel {
  readonly near: ModelData
  readonly far: ModelData
}
export type FleetModels = Readonly<Record<ModelName, FleetModel>>

const BUILDERS: Readonly<Record<ModelName, (roundness: number) => ModelData>> = {
  ...{ motorcycle, tuktuk, bicycle, handcart, minibus, bus, doubleDecker, tram },
  light: trafficLight,
}
const ROUND = { near: 0.8, far: 0.3 } as const
/** Many motorcycles are close to you at the same time, and yours stays the finest. */
const ROUND_NEAR: Partial<Readonly<Record<ModelName, number>>> = { motorcycle: 0.52, tram: 0.7 }

export const buildFleet = (): FleetModels =>
  Object.fromEntries(
    Object.entries(BUILDERS).map(([name, build]) => [
      name,
      { near: build(ROUND_NEAR[name as ModelName] ?? ROUND.near), far: build(ROUND.far) },
    ]),
  ) as unknown as FleetModels

export const buffersOfFleet = (models: FleetModels): ArrayBuffer[] =>
  Object.values(models).flatMap(({ near, far }: FleetModel) =>
    [near, far].flatMap(({ corners, index }) => [corners.buffer, index.buffer]),
  )
