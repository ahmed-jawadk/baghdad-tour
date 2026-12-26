import { DuckDBInstance, type Json } from '@duckdb/node-api'
import { ORIGIN_UTM, UTM_EPSG } from '../../src/shared/geo.ts'

export type Row = Record<string, Json>

export interface Database {
  run(sql: string): Promise<void>
  all<T = Row>(sql: string): Promise<T[]>
  close(): void
}

/** DuckDB is a database that runs inside Node. Its spatial extension does the heavy map geometry. */
export async function openDatabase(file = ':memory:'): Promise<Database> {
  const instance = await DuckDBInstance.create(file, { memory_limit: '7GB', threads: '10' })
  const connection = await instance.connect()
  await connection.run(
    'INSTALL spatial; LOAD spatial; SET geometry_always_xy = true; SET preserve_insertion_order = false;',
  )
  // Longitude and latitude to world metres around Tahrir Square.
  await connection.run(`CREATE OR REPLACE TEMP MACRO to_world(g) AS
    ST_Translate(ST_Transform(g, 'EPSG:4326', '${UTM_EPSG}'), ${-ORIGIN_UTM.x}, ${-ORIGIN_UTM.y})`)
  return {
    run: async (sql) => {
      await connection.run(sql)
    },
    all: async <T>(sql: string) => (await connection.runAndReadAll(sql)).getRowObjectsJson() as T[],
    close: () => {
      connection.closeSync()
      instance.closeSync()
    },
  }
}

export const quote = (text: string): string => `'${text.replaceAll("'", "''")}'`
