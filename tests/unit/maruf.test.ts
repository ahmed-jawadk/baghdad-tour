import { describe, expect, it } from 'vitest'
import { MeshWriter } from '../../src/engine/city/build/mesh-writer.ts'
import { buildLandmark } from '../../src/engine/city/landmarks/build-landmark.ts'
import { Shaper } from '../../src/engine/city/landmarks/kit/shaper.ts'
import { addShell } from '../../src/engine/city/landmarks/kit/shell.ts'
import { smooth } from '../../src/engine/city/landmarks/kit/stuff.ts'
import {
  crestAt,
  GABLE,
  MINARET,
  rimAt,
  roofAt,
} from '../../src/engine/city/landmarks/models/maruf/sizes.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { wrongTriangles } from './triangles.ts'

/** Stands in the middle of the world and looks south: right is east, and behind is north. */
const site = {
  ...{ id: 'maruf', x: 0, y: 20, up: 0, clear: 0, rounds: [] },
  shapes: [
    [[-6.3, -0.6, 6.3, -0.6, 24, 22, 0, 47, -24, 22]],
    [[-15, 46, -2.5, 46, -2.5, 54, -15, 54]],
    [[-5.5, -80, 5.5, -80, 5.5, -0.6, -5.5, -0.6]],
  ],
}

describe('a curved surface', () => {
  it.each([true, false])('looks to the side that it was told, %s', (left) => {
    const mesh = new MeshWriter(0, 0)
    // Along is right and across is up, seen from the front.
    addShell(new Shaper(mesh, 0, 0, 0), (u, v) => [u * 4, Math.sin(v * 2), v * 3], {
      ...{ pieces: [4, 4], stuff: smooth('#ffffff'), left },
    })
    const data = mesh.finish()
    expect(wrongTriangles(data)).toBe(0)
    // The front looks south, which is +z on the graphics card.
    const south = data.normal[2] ?? 0
    expect(south > 0).toBe(left)
  })
})

describe('جامع الشيخ معروف', () => {
  const { main, ride, footprints, near } = buildLandmark(site, true)

  it('has two equal wings, and a roof that ends at their dark edges', () => {
    for (const along of [0, 0.3, 0.7, 1]) {
      const [right, left] = [rimAt(along, 1), rimAt(along, -1)]
      expect(right[0]).toBeCloseTo(-left[0])
      expect(right[1]).toBeCloseTo(left[1])
      expect(roofAt(along, 1)).toEqual(crestAt(along, 1))
      expect(roofAt(along, 0)[2]).toBeLessThanOrEqual(crestAt(along, 1)[2])
      expect(crestAt(along, 1)[2]).toBeGreaterThan(right[2])
    }
  })

  it('can be seen from outside, and is as high as measured', () => {
    expect(wrongTriangles(main)).toBe(0)
    expect(near && wrongTriangles(near)).toBe(0)
    const heights = main.position.filter((_, i) => i % 3 === 1)
    const top = heights.reduce((most, up) => Math.max(most, up), 0)
    expect(top).toBeGreaterThan(MINARET.tip)
    expect(top).toBeLessThan(MINARET.tip + 1.5)
    expect(Math.max(...footprints.heights)).toBeCloseTo(MINARET.tip, 1)
  })

  it('lets you ride up to the door without a bump, between two railings', () => {
    const terrain = new CityTerrain(() => [ride])
    let height = terrain.footing(0, -83, 0).height
    for (let y = -83; y < -1; y += 0.25) {
      const next = terrain.footing(0, y, height)
      expect(Math.abs(next.height - height)).toBeLessThan(0.02)
      expect(terrain.touch(0, y, 0.36, next.height + 0.3, next.height + 1.5, 0, y)).toBeNull()
      height = next.height
    }
    expect(height).toBeCloseTo(GABLE.deck)
    for (const x of [-5.1, 5.1])
      expect(terrain.touch(x * 0.99, -40, 0.36, 1, 2, 0, -40)).not.toBeNull()
    expect(terrain.touch(0, -0.5, 0.36, 1.8, 3, 0, -2)).not.toBeNull()
  })
})
