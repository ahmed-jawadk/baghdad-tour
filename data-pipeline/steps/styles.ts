import { readFileSync } from 'node:fs'
import { FILES } from '../config.ts'
import { quote, type Database } from '../lib/db.ts'
import { log } from '../lib/log.ts'

/** The street of columns. Its name is the same on every piece of the map. */
const COLONNADE = 'شارع الرشيد'
/** Metres from the middle of the street to a front wall that stands on columns. */
const COLONNADE_REACH = 15
const TRADE_REACH = 8

/** Streets that live from one trade. The shops on the map confirm the books, and Safafeer means coppersmiths. */
const TRADES = {
  books: ['شارع المتنبي', 'شارع السراي', 'سوق السراي'],
  copper: ['سوق الصفافير'],
} as const

const MAIN_ROADS = `('trunk', 'primary', 'secondary', 'tertiary')`
/** Smaller streets have shops on both sides when the map shows at least this many, and this many every 100 metres. */
const SHOPS = { reach: 16, least: 2, density: 1 } as const

interface OldQuarter {
  readonly name: string
  readonly radius: number
  /** How many of its small houses are old, from 0 to 1. */
  readonly share?: number
  /** Only when the map doesn't know the name. */
  readonly lat?: number
  readonly lon?: number
}

/** A number from 0 to 1 that stays the same for one building in every build. */
const chance = (shape: string): string =>
  `(abs(round(ST_X(ST_Centroid(${shape})) * 73 + ST_Y(ST_Centroid(${shape})) * 179))::BIGINT % 997) / 997.0`

/** Square metres. A larger old building is a khan, a school or a mosque, and a smaller modern plot has no garden. */
const OLD_HOUSE = 420
const VILLA = { smallest: 165, largest: 900 } as const

/**
 * Creates the tables shop_streets and building_style: which streets have shops, and how a building is dressed.
 * The map says where the shops, the quarters and Al-Rashid Street are. What a single house looks like is our guess.
 */
export async function styles(db: Database): Promise<void> {
  const names = (list: readonly string[]): string => list.map(quote).join(', ')
  await db.run(`CREATE OR REPLACE TEMP TABLE shop_points AS SELECT id, g FROM points
    WHERE tags['shop'] IS NOT NULL OR tags['amenity'] IN ('cafe', 'restaurant', 'fast_food', 'pharmacy', 'marketplace')`)
  await db.run(`CREATE OR REPLACE TABLE shop_streets AS
    WITH busy AS (SELECT r.id FROM roads r JOIN shop_points s ON ST_DWithin(r.g, s.g, ${SHOPS.reach})
      WHERE r.level = 0 AND r.kind IN ('street', 'service', 'pedestrian', 'path')
      GROUP BY r.id, r.g HAVING count(*) >= ${SHOPS.least} AND count(*) / (ST_Length(r.g) / 100) >= ${SHOPS.density})
    SELECT id, CASE WHEN ar IN (${names(TRADES.books)}) THEN 'books' WHEN ar IN (${names(TRADES.copper)}) THEN 'copper' ELSE 'mixed' END AS shops
    FROM roads WHERE level = 0 AND NOT link AND (id IN (SELECT id FROM busy) OR kind IN ${MAIN_ROADS}
      OR ar IN (${names([...TRADES.books, ...TRADES.copper, COLONNADE])}))`)

  const { quarters } = JSON.parse(readFileSync(FILES.oldQuarters, 'utf8')) as {
    quarters: readonly OldQuarter[]
  }
  const rows = quarters
    .map(({ name, radius, share = 1, lat, lon }) =>
      [quote(name), radius, share, lat ?? 'NULL', lon ?? 'NULL'].join(', '),
    )
    .map((row) => `(${row})`)
    .join(', ')
  await db.run(`CREATE OR REPLACE TEMP TABLE old_quarters AS SELECT q.name, q.share, ST_Buffer(q.g, q.radius, 8) AS g FROM (
      SELECT q.*, coalesce(p.g, to_world(ST_Point(q.lon, q.lat))) AS g
      FROM (VALUES ${rows}) q(name, radius, share, lat, lon)
      LEFT JOIN points p ON q.lat IS NULL AND p.tags['place'] IS NOT NULL AND q.name IN (p.tags['name'], p.tags['name:ar']))  q`)
  const [missing] = await db.all<{ names: string | null }>(
    `SELECT string_agg(name, ', ') AS names FROM old_quarters WHERE g IS NULL`,
  )
  if (missing?.names) throw new Error(`These old quarters are not on the map: ${missing.names}`)

  await db.run(`CREATE OR REPLACE TEMP TABLE colonnade AS SELECT DISTINCT b.id FROM buildings b
    JOIN roads r ON r.ar = ${quote(COLONNADE)} AND r.level = 0 AND ST_DWithin(b.g, r.g, ${COLONNADE_REACH})
    WHERE b.kind IN ('generic', 'shop', 'hotel')`)
  await db.run(`CREATE OR REPLACE TEMP TABLE in_old_quarter AS SELECT DISTINCT b.id FROM buildings b
    JOIN old_quarters q ON ST_Contains(q.g, ST_Centroid(b.g)) WHERE ${chance('b.g')} < q.share`)
  // The streets of books and copper are lined with brick houses of any size.
  // Only a handful of streets, so they are picked first. Otherwise the database compares every road with every building.
  await db.run(`CREATE OR REPLACE TEMP TABLE trade_streets AS SELECT r.g FROM roads r JOIN shop_streets s USING (id)
    WHERE s.shops IN ('books', 'copper')`)
  await db.run(`CREATE OR REPLACE TEMP TABLE on_trade_street AS SELECT DISTINCT b.id FROM buildings b
    JOIN trade_streets t ON ST_DWithin(b.g, t.g, ${TRADE_REACH}) WHERE b.kind IN ('generic', 'house', 'shop')`)
  await db.run(`CREATE OR REPLACE TABLE building_style AS SELECT b.id,
      CASE WHEN c.id IS NOT NULL THEN 'arcade'
        WHEN t.id IS NOT NULL THEN 'old'
        WHEN o.id IS NOT NULL AND b.kind IN ('generic', 'house', 'shop') AND f.area < ${OLD_HOUSE} THEN 'old'
        WHEN o.id IS NULL AND b.kind IN ('generic', 'house') AND NOT f.main_road
          AND f.area BETWEEN ${VILLA.smallest} AND ${VILLA.largest} THEN 'villa'
        ELSE 'modern' END AS style
    FROM buildings b JOIN building_facts f USING (id) LEFT JOIN colonnade c USING (id) LEFT JOIN in_old_quarter o USING (id)
      LEFT JOIN on_trade_street t USING (id)`)

  const count = async (table: string, column: string): Promise<string> =>
    (
      await db.all<{ name: string; n: number }>(
        `SELECT ${column} AS name, count(*)::INT AS n FROM ${table} GROUP BY 1 ORDER BY 2 DESC`,
      )
    )
      .map(({ name, n }) => `${name} ${n}`)
      .join(', ')
  log(`shop streets: ${await count('shop_streets', 'shops')}`)
  log(`building styles: ${await count('building_style', 'style')}`)
}
