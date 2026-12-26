import { describe, expect, it } from 'vitest'
import { buildGraph, largestComponent } from '../../data-pipeline/lib/graph.ts'
import { estimateHeight } from '../../data-pipeline/lib/heights.ts'
import {
  loadMunicipalities,
  municipalityOfMahalla,
  normaliseArabic,
} from '../../data-pipeline/lib/municipality.ts'
import { distanceToLine, insideShape } from '../../src/engine/world/geometry.ts'
import { locate } from '../../src/engine/world/locate.ts'
import { formatName } from '../../src/shared/streets.ts'
import type { Districts } from '../../src/shared/world.ts'

describe('municipalities', () => {
  const list = loadMunicipalities()

  it('has 15, with 8 in Rusafa and 7 in Karkh', () => {
    expect(list).toHaveLength(15)
    expect(list.filter((m) => m.side === 'rusafa')).toHaveLength(8)
  })

  it.each([
    [311, 'adhamiya'],
    [101, 'rusafa'],
    [215, 'khadhra'],
    [516, 'sadr-2'],
    [875, 'rashid'],
    [929, 'karrada'],
  ])('puts mahalla %i in %s', (mahalla, id) => {
    expect(municipalityOfMahalla(mahalla, list)).toBe(id)
  })

  it('admits when it does not know', () => {
    expect(municipalityOfMahalla(999999, list)).toBeNull()
  })

  it('sees spelling variants as the same name', () => {
    expect(normaliseArabic('حي أور')).toBe(normaliseArabic('اور'))
    expect(normaliseArabic('الأعظمية')).toBe(normaliseArabic('الاعظميه'))
  })
})

describe('street names', () => {
  it('explains address codes in both languages', () => {
    const code = { ar: '311-10', en: '' }
    expect(formatName(code, 'ar')).toBe('محلة 311، شارع 10')
    expect(formatName(code, 'en')).toBe('Mahalla 311, Street 10')
  })

  it('shows the real name instead of inventing a translation', () => {
    expect(formatName({ ar: 'شارع المتوكل', en: '' }, 'en')).toBe('شارع المتوكل')
  })
})

describe('road network', () => {
  const road = (...refs: string[]) => ({
    refs,
    points: refs.flatMap((_, i) => [i * 10, 0]),
    named: true,
    canStart: true,
    main: false,
  })

  it('joins roads that share a point', () => {
    const graph = buildGraph([road('a', 'b', 'c'), road('d', 'b', 'e'), road('x', 'y')])
    expect(graph.get('b')?.next.size).toBe(4)
    expect(largestComponent(graph).size).toBe(5)
  })

  it('does not start on a bridge', () => {
    const graph = buildGraph([road('a', 'b'), { ...road('b', 'c'), canStart: false }])
    expect(graph.get('b')?.canStart).toBe(false)
  })
})

describe('building heights', () => {
  const facts = {
    kind: 'house',
    style: 'modern',
    area: 200,
    mainRoad: false,
    municipality: 'adhamiya',
  } as const

  it('gives houses one to three floors', () => {
    for (let chance = 0; chance < 1; chance += 0.05) {
      const height = estimateHeight({ ...facts, chance })
      expect(height).toBeGreaterThanOrEqual(4.3)
      expect(height).toBeLessThanOrEqual(11.1)
    }
  })

  it('makes main roads in the centre taller', () => {
    const centre = estimateHeight({
      ...facts,
      kind: 'shop',
      mainRoad: true,
      municipality: 'rusafa',
      chance: 0.6,
    })
    expect(centre).toBeGreaterThan(estimateHeight({ ...facts, chance: 0.6 }))
  })
})

describe('finding where you are', () => {
  const square = [0, 0, 100, 0, 100, 100, 0, 100]
  const districts: Districts = {
    municipalities: [
      {
        id: 'rusafa',
        side: 'rusafa',
        ar: 'مركز الرصافة',
        en: 'Rusafa',
        label: [0, 0],
        shapes: [[square]],
      },
    ],
    neighbourhoods: [
      {
        ar: 'حي الكيلاني',
        en: '',
        municipality: 'rusafa',
        estimated: false,
        label: [0, 0],
        shapes: [[square]],
      },
    ],
    areaNames: [{ ar: 'الباب الشرقي', en: 'Bab Al-Sharqi', x: 20, y: 20, radius: 15 }],
  }

  it('prefers the everyday name near Tahrir', () => {
    expect(locate(districts, 22, 22).area?.ar).toBe('الباب الشرقي')
    expect(locate(districts, 22, 22).municipality?.ar).toBe('مركز الرصافة')
  })

  it('uses the neighbourhood further away, and nothing outside the city', () => {
    expect(locate(districts, 80, 80).area?.ar).toBe('حي الكيلاني')
    expect(locate(districts, 500, 500)).toEqual({ area: null, municipality: null })
  })

  it('knows holes and distances', () => {
    expect(insideShape(50, 50, [square, [40, 40, 60, 40, 60, 60, 40, 60]])).toBe(false)
    expect(distanceToLine(50, 30, [0, 0, 100, 0])).toBe(30)
  })
})
