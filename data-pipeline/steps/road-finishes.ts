import { readFileSync } from 'node:fs'
import type { RoadFinish } from '../../src/shared/tile.ts'
import { FILES } from '../config.ts'
import type { Database } from '../lib/db.ts'

/** The flyovers and underpasses with a look of their own, by the id of their road. */
export async function readRoadFinishes(db: Database): Promise<ReadonlyMap<string, RoadFinish>> {
  const { roads } = JSON.parse(readFileSync(FILES.roadFinishes, 'utf8')) as {
    roads: readonly { readonly finish: RoadFinish; readonly ways: readonly number[] }[]
  }
  const finishes = new Map(
    roads.flatMap(({ finish, ways }) => ways.map((way) => [String(way), finish] as const)),
  )
  const found = await db.all<{ id: string }>(
    `SELECT id::VARCHAR AS id FROM roads WHERE id IN (${[...finishes.keys()].join(', ')})`,
  )
  const lost = [...finishes.keys()].filter((way) => !found.some(({ id }) => id === way))
  if (lost.length > 0) throw new Error(`Not on the map any more: roads ${lost.join(', ')}`)
  return finishes
}
