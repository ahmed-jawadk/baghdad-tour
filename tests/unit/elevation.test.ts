import { describe, expect, it } from 'vitest'
import {
  raiseRoads,
  type ElevationRoad,
  type RaisedLine,
} from '../../data-pipeline/lib/elevation.ts'

/** A straight road along the x axis, with a junction id at every point. */
const road = (
  id: string,
  stops: readonly (readonly [string, number])[],
  target = 0,
): ElevationRoad => ({
  id,
  refs: stops.map(([ref]) => ref),
  points: stops.flatMap(([, x]) => [x, 0]),
  target,
  stairs: false,
})

function heightAt(line: RaisedLine | undefined, x: number): number {
  if (!line) return 0
  for (let i = 0; i + 1 < line.heights.length; i++) {
    const [x0, x1] = [line.points[i * 2] ?? 0, line.points[i * 2 + 2] ?? 0]
    const [low, high] = [Math.min(x0, x1), Math.max(x0, x1)]
    if (x < low || x > high) continue
    const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0)
    return (line.heights[i] ?? 0) * (1 - t) + (line.heights[i + 1] ?? 0) * t
  }
  return 0
}

function steepest({ points, heights }: RaisedLine): number {
  let worst = 0
  for (let i = 0; i + 1 < heights.length; i++) {
    const run = Math.hypot(
      (points[i * 2 + 2] ?? 0) - (points[i * 2] ?? 0),
      (points[i * 2 + 3] ?? 0) - (points[i * 2 + 1] ?? 0),
    )
    worst = Math.max(worst, Math.abs((heights[i + 1] ?? 0) - (heights[i] ?? 0)) / run)
  }
  return worst
}

describe('ramps', () => {
  it('leaves normal roads alone', () => {
    expect(
      raiseRoads([
        road('flat', [
          ['a', 0],
          ['b', 100],
        ]),
      ]).size,
    ).toBe(0)
  })

  it('climbs smoothly to a bridge and down again', () => {
    const raised = raiseRoads([
      road('west', [
        ['a', -400],
        ['b', 0],
      ]),
      road(
        'bridge',
        [
          ['b', 0],
          ['c', 80],
        ],
        6,
      ),
      road('east', [
        ['c', 80],
        ['d', 480],
      ]),
    ])
    expect(heightAt(raised.get('bridge'), 40)).toBeCloseTo(6)
    expect(heightAt(raised.get('west'), -0.01)).toBeCloseTo(6, 1)
    expect(heightAt(raised.get('west'), -300)).toBeCloseTo(0)
    for (const line of raised.values()) expect(steepest(line)).toBeLessThan(0.1)
  })

  it('stays down between two tunnels, like the middle of Tahrir Square', () => {
    const raised = raiseRoads([
      road('in', [
        ['a', -300],
        ['b', 0],
      ]),
      road(
        'tunnel 1',
        [
          ['b', 0],
          ['c', 40],
        ],
        -5.5,
      ),
      road('open', [
        ['c', 40],
        ['d', 110],
      ]),
      road(
        'tunnel 2',
        [
          ['d', 110],
          ['e', 150],
        ],
        -5.5,
      ),
      road('out', [
        ['e', 150],
        ['f', 450],
      ]),
    ])
    expect(heightAt(raised.get('open'), 75)).toBeCloseTo(-5.5)
    expect(heightAt(raised.get('in'), -290)).toBeCloseTo(0)
    expect(heightAt(raised.get('in'), -40)).toBeLessThan(-2)
  })

  it('keeps the street flat when a footbridge starts on it', () => {
    const footbridge: ElevationRoad = {
      ...road(
        'footbridge',
        [
          ['b', 0],
          ['c', 40],
        ],
        6,
      ),
      stairs: true,
    }
    const raised = raiseRoads([
      road('street', [
        ['a', -100],
        ['b', 0],
        ['d', 100],
      ]),
      footbridge,
    ])
    expect(raised.get('street')).toBeUndefined()
    expect(heightAt(raised.get('footbridge'), 0)).toBeCloseTo(0)
    expect(heightAt(raised.get('footbridge'), 20)).toBeCloseTo(6)
  })

  it('comes down slowly on a long bridge with many points', () => {
    const stops = Array.from({ length: 81 }, (_, i) => [`b${i}`, i * 10] as const)
    const raised = raiseRoads([
      road('bridge', stops, 12),
      road(
        'lower',
        [
          ['b80', 800],
          ['c', 1000],
        ],
        6,
      ),
    ])
    const bridge = raised.get('bridge')
    expect(heightAt(bridge, 800)).toBeCloseTo(6)
    expect(heightAt(bridge, 400)).toBeCloseTo(12)
    expect(steepest(bridge ?? { points: [], heights: [] })).toBeLessThan(0.1)
  })

  it('ends a ramp where the next bridge begins', () => {
    const raised = raiseRoads([
      road(
        'high',
        [
          ['a', 0],
          ['b', 60],
        ],
        6,
      ),
      road('between', [
        ['b', 60],
        ['x', 120],
        ['c', 150],
      ]),
      road(
        'tunnel',
        [
          ['c', 150],
          ['d', 190],
        ],
        -5.5,
      ),
      road('after', [
        ['d', 190],
        ['e', 210],
        ['f', 500],
      ]),
    ])
    const between = raised.get('between')
    expect(between?.heights[0]).toBeCloseTo(6)
    expect(between?.heights.at(-1)).toBeCloseTo(-5.5)
    expect(raised.get('after')?.heights[0]).toBeCloseTo(-5.5)
  })

  it('stays high between two bridges at a crossing', () => {
    // Two ends of equal height, 10 m apart, must not turn each other into cliffs.
    const raised = raiseRoads([
      road(
        'bridge',
        [
          ['a', 0],
          ['b', 100],
        ],
        6,
      ),
      road('crossing', [
        ['b', 100],
        ['c', 110],
      ]),
      road(
        'second',
        [
          ['c', 110],
          ['d', 210],
        ],
        6,
      ),
      {
        ...road('down', [
          ['c', 0],
          ['e', 300],
        ]),
        points: [110, 0, 110, 300],
      },
    ])
    const down = raised.get('down') ?? { points: [], heights: [] }
    expect(down.heights[0]).toBeCloseTo(6)
    expect(steepest(down)).toBeLessThan(0.11)
  })

  it('gives connected roads the same height where they meet', () => {
    const raised = raiseRoads([
      road(
        'bridge',
        [
          ['a', 0],
          ['b', 60],
        ],
        6,
      ),
      road('ramp', [
        ['b', 60],
        ['c', 90],
      ]),
      road('after', [
        ['c', 90],
        ['d', 400],
      ]),
    ])
    expect(raised.get('ramp')?.heights.at(-1)).toBeCloseTo(raised.get('after')?.heights[0] ?? -1)
  })
})
