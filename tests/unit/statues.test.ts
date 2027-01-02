import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import type { Person } from '../../data-pipeline/statues/body.ts'
import { Clay } from '../../data-pipeline/statues/clay.ts'
import { ball, drape, gown } from '../../data-pipeline/statues/cloth.ts'
import { Pose } from '../../data-pipeline/statues/pose.ts'
import { reliefOf } from '../../data-pipeline/statues/relief.ts'
import type { Vec } from '../../data-pipeline/statues/vector.ts'
import { statueFiles } from '../../src/engine/city/landmarks/statues.ts'
import { decodeStatue, encodeStatue } from '../../src/shared/statue.ts'

const FOLDER = new URL('../../src/assets/statues/', import.meta.url)
const files = readdirSync(FOLDER)

describe('a statue as a file', () => {
  const skin = {
    position: [0, 0, 0, 2, 0, 0, 0, 3, 0, 2, 3, 1.5],
    normal: [0, 0, 1, 0, 1, 0, -1, 0, 0, 0, 0, -1],
    index: [3, 1, 0, 0, 2, 3],
    hollow: [0, 0.2, 0.6, 1],
  }

  it('comes back as it went in', () => {
    const back = decodeStatue(encodeStatue(skin))
    expect(back.index).toHaveLength(6)
    // The corners change their order, so every corner of every triangle is compared.
    skin.index.forEach((corner, i) => {
      const now = back.index[i] ?? 0
      for (const axis of [0, 1, 2]) {
        expect(back.position[now * 3 + axis]).toBeCloseTo(skin.position[corner * 3 + axis] ?? 0, 3)
        expect(back.normal[now * 3 + axis]).toBeCloseTo(skin.normal[corner * 3 + axis] ?? 0, 2)
      }
      expect(back.hollow?.[now]).toBeCloseTo(skin.hollow[corner] ?? 0, 2)
    })
  })

  it('refuses a file that was cut off', () => {
    expect(() => decodeStatue(encodeStatue(skin).slice(0, -1))).toThrow('wrong length')
  })
})

describe('the statues of the game', () => {
  it.each(files)('%s is complete and light enough for a phone', (file) => {
    const packed = readFileSync(new URL(file, FOLDER))
    expect(packed.length).toBeLessThan(file.endsWith('-far.bin') ? 30_000 : 450_000)
    const { position, normal, index } = decodeStatue(gunzipSync(packed))
    const values = Array.from(position)
    expect(values.every(Number.isFinite)).toBe(true)
    expect(Array.from(index).every((corner) => corner < position.length / 3)).toBe(true)
    const lengths = Array.from({ length: normal.length / 3 }, (_, i) =>
      Math.hypot(normal[i * 3] ?? 0, normal[i * 3 + 1] ?? 0, normal[i * 3 + 2] ?? 0),
    )
    expect(lengths.filter((length) => length < 0.9)).toHaveLength(0)
  })

  it('have a simple version for people far away, and only that one is loaded from there', () => {
    for (const place of ['kahramana', 'mutanabbi', 'rusafi', 'saving-culture', 'shahrazad']) {
      const [near, far] = [statueFiles(place, true), statueFiles(place, false)]
      expect(near).toHaveLength(far.length * 2)
      expect(far.every(([name]) => name.endsWith('-far'))).toBe(true)
    }
    expect(statueFiles('shaheed', true)).toHaveLength(0)
  })
})

describe('the workshop', () => {
  it('closes a hand to a fist: the tip of a finger comes back to the palm', () => {
    const bone = (name: string, parent: string | null, head: Vec, tail: Vec) => ({
      ...{ name, parent, head, tail },
    })
    const row = (number: number, x: number) => [
      bone(`finger${number}-1.R`, 'wrist.R', [x, -0.1, 0], [x, -0.14, 0]),
      bone(`finger${number}-2.R`, `finger${number}-1.R`, [x, -0.14, 0], [x, -0.17, 0]),
      bone(`finger${number}-3.R`, `finger${number}-2.R`, [x, -0.17, 0], [x, -0.19, 0]),
    ]
    const bones = [
      bone('wrist.R', null, [0, 0, 0], [0, -0.1, 0]),
      ...[...row(2, 0.03), ...row(3, 0.01), ...row(5, -0.03)],
    ]
    const hand: Person = {
      ...{ corners: new Float64Array(), quads: new Uint32Array(), bones, weights: {} },
    }
    const tip = new Pose(hand).finger('R', 3, [100, 60, 0]).end('finger3-3.R')
    const straight = new Pose(hand).end('finger3-3.R')
    // Past 90 degrees it used to bend the other way, and then the tip pointed away from the hand.
    expect(tip[1]).toBeGreaterThan(-0.06)
    expect(straight[1]).toBeCloseTo(-0.19)
  })

  it('hangs a gown between its rings, and no lower', () => {
    const cloth = gown(
      [
        [1, 0, 0, 0.2, 0.15],
        [0, 0, 0, 0.4, 0.3],
      ],
      { count: 8, deep: [0, 0] },
    )
    expect(cloth(0.3, 0.1, 0)).toBeLessThan(0)
    expect(cloth(0.3, 0.95, 0)).toBeGreaterThan(0)
    expect(cloth(0, 1.1, 0)).toBeGreaterThan(0)
    expect(cloth(0, -0.1, 0)).toBeGreaterThan(0)
  })

  it('reads the verse of المتنبي from the right: its first letter is a tall alif', () => {
    const ink = reliefOf(0)
    const column = (from: number, to: number): number =>
      Array.from({ length: 400 }, (_, i) =>
        ink(from + ((to - from) * (i % 20)) / 20, 0.15 + (0.5 * Math.floor(i / 20)) / 20),
      ).reduce((sum, v) => sum + v, 0)
    expect(column(0.97, 1)).toBeGreaterThan(100)
    expect(ink(-0.1, 0.5)).toBe(0)
  })

  it('lets cloth fall straight down from the widest place', () => {
    const clay = new Clay([-1, -1, -1], [1, 1, 1], 0.1)
    const round = ball([0, 0.4, 0], [0.5, 0.5, 0.5])
    clay.work((_, x, y, z) => round(x, y, z))
    expect(clay.at(0.4, -0.5, 0)).toBeGreaterThan(0)
    drape(clay, 0.4, 0.05)
    expect(clay.at(0.4, -0.5, 0)).toBeLessThan(0)
    expect(clay.at(0.6, -0.5, 0)).toBeGreaterThan(0)
  })
})
