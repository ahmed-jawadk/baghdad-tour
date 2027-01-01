import type { Database } from '../lib/db.ts'
import { cutLine, type NamedLine } from '../lib/cut-line.ts'

/**
 * The pieces of a road that is cut in three: ramp, bridge and ramp. The first one keeps the id of the map, and the
 * others get ids below zero, which the map never uses.
 */
export const piecesOf = (way: number): readonly [number, number, number] => [
  way,
  -(way * 10 + 1),
  -(way * 10 + 2),
]

const COLUMNS = 'kind, oneway, link, bridge, tunnel, restricted, level, ar, en'

/** The line as it is on the map, also when our own table already has the pieces of it. */
async function lineOnMap(db: Database, way: number): Promise<NamedLine> {
  const [row] = await db.all<{ refs: string[]; line: string }>(
    `SELECT refs::VARCHAR[] AS refs, ST_AsGeoJSON(g) AS line FROM ways WHERE id = ${way}`,
  )
  if (!row) throw new Error(`way ${way} is not on the map any more`)
  const { coordinates } = JSON.parse(row.line) as { coordinates: [number, number][] }
  return { refs: row.refs, points: coordinates }
}

const refsOf = ({ refs }: NamedLine): string => `[${refs.join(', ')}]::BIGINT[]`
const shapeOf = ({ points }: NamedLine): string =>
  `ST_GeomFromText('LINESTRING(${points.map((point) => point.join(' ')).join(', ')})')`

/** The map draws a road and its bridge as one line. This cuts it, so that the bridge can be narrower than its ramps. */
export async function narrowBridge(
  db: Database,
  way: number,
  width: number,
  { from, long }: { readonly from: number; readonly long: number },
): Promise<void> {
  const [ramp, bridge, otherRamp] = piecesOf(way)
  const [first, rest] = cutLine(await lineOnMap(db, way), from, String(bridge))
  const [middle, last] = cutLine(rest, long, String(otherRamp))
  await db.run(`UPDATE roads SET refs = ${refsOf(first)}, g = ${shapeOf(first)} WHERE id = ${ramp}`)
  await db.run(`DELETE FROM roads WHERE id IN (${bridge}, ${otherRamp})`)
  for (const [id, line, wide] of [
    [bridge, middle, width],
    [otherRamp, last, 'width'],
  ] as const)
    await db.run(`INSERT INTO roads (id, ${COLUMNS}, width, refs, g)
      SELECT ${id}, ${COLUMNS}, ${wide}, ${refsOf(line)}, ${shapeOf(line)} FROM roads WHERE id = ${way}`)
}
