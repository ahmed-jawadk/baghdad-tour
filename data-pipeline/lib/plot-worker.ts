/** Runs on its own processor core: takes pieces of land and sends back plots as text, one shape per line. */
import { parentPort, workerData } from 'node:worker_threads'
import type { Polygon } from 'polygon-clipping'
import { makePlots, polygonArea } from './plots.ts'
import { seededRandom, seedFromPosition } from '../../src/shared/random.ts'

export interface Piece {
  /** Area of the whole block and the number of buildings detected in it. */
  readonly area: number
  readonly n: number
  /** GeoJSON polygon. */
  readonly shape: string
}

/** Detected fragments per real plot, judged by eye in Hayy Al-Qahira and Sadr City. An estimate. */
const FRAGMENTS_PER_PLOT = 1.5
const SMALLEST_TARGET = 110
const LARGEST_TARGET = 420

const lines: string[] = []
for (const { area, n, shape } of workerData as readonly Piece[]) {
  const polygon = (JSON.parse(shape) as { coordinates: Polygon }).coordinates
  const start = polygon[0]?.[0]
  if (!start || polygonArea(polygon) < 30) continue
  const targetArea = Math.min(
    LARGEST_TARGET,
    Math.max(SMALLEST_TARGET, (FRAGMENTS_PER_PLOT * area) / n),
  )
  const random = seededRandom(seedFromPosition(start[0], start[1]))
  for (const plot of makePlots(polygon, { targetArea, random })) {
    const rings = plot.map(
      (ring) => `(${ring.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(', ')})`,
    )
    lines.push(`POLYGON (${rings.join(', ')})\n`)
  }
}
parentPort?.postMessage(lines.join(''))
