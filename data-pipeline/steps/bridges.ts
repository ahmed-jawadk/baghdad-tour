import { readFileSync } from 'node:fs'
import type { BridgeDeck } from '../../src/shared/landmarks.ts'
import { FILES } from '../config.ts'
import type { Database } from '../lib/db.ts'
import { joinLines, measureDeck, withRise } from '../lib/deck.ts'
import type { RaisedLine } from '../lib/elevation.ts'
import { log } from '../lib/log.ts'

/** A bridge with its own model in data/reference/landmarks.json. */
interface BridgeInput {
  /** The ids of its road from bank to bank. A second list is the road in the other direction. */
  readonly lines: readonly (readonly number[])[]
  readonly from: number
  readonly spans: readonly number[]
  readonly rise: number
  /** The width of the road, where the one that we work out from the map is wrong. */
  readonly road?: { readonly width: number; readonly ways: readonly number[] }
}

/**
 * Prepares the streets for the bridges that have their own model: corrects their width, lets them rise to the middle of
 * the river, and returns the line of every deck. Call it before anything else reads the heights.
 */
export async function fitBridges(
  db: Database,
  raised: Map<string, RaisedLine>,
): Promise<Map<string, BridgeDeck>> {
  const { landmarks } = JSON.parse(readFileSync(FILES.landmarks, 'utf8')) as {
    landmarks: readonly { readonly id: string; readonly bridge?: BridgeInput }[]
  }
  const decks = new Map<string, BridgeDeck>()
  for (const { id, bridge } of landmarks) {
    if (!bridge) continue
    const { lines, from, spans, rise, road } = bridge
    if (road)
      await db.run(`UPDATE roads SET width = ${road.width} WHERE id IN (${road.ways.join(', ')})`)
    const lineOf = (way: number): RaisedLine => {
      const line = raised.get(String(way))
      if (!line) throw new Error(`${id}: way ${way} is not a bridge any more`)
      return line
    }
    const span = { from, long: spans.reduce((sum, metres) => sum + metres, 0) }
    const guide = joinLines((lines[0] ?? []).map(lineOf))
    for (const way of lines.flat())
      raised.set(String(way), withRise(lineOf(way), guide, span, rise))
    const [widest] = await db.all<{ width: number }>(
      `SELECT max(width) AS width FROM roads WHERE id IN (${lines.flat().join(', ')})`,
    )
    const joined = lines.map((ways) => joinLines(ways.map(lineOf)))
    decks.set(id, { ...measureDeck(joined, span, widest?.width ?? 0), spans })
  }
  log(`fitted ${decks.size} bridges to their models`)
  return decks
}
