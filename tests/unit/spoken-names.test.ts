import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { chooseSpokenName, type SpokenNameList } from '../../data-pipeline/lib/spoken-names.ts'

const list = JSON.parse(readFileSync('data/reference/spoken-names.json', 'utf8')) as SpokenNameList
const choose = (ar: string, second: string, secondEn = ''): string | undefined =>
  chooseSpokenName({ ar, second, secondEn }, list)?.ar

describe('names that people use for a street', () => {
  it('gives a street with only a number its real name', () => {
    expect(choose('108-51', 'شارع العطارين')).toBe('شارع العطارين')
    expect(choose('', 'سريع الدورة')).toBe('سريع الدورة')
  })

  it('keeps the number when the second name is a number, a business or missing', () => {
    expect(choose('101-15', 'شارع 36')).toBeUndefined()
    expect(choose('613-47', 'شارع مشويات كباب حازم')).toBeUndefined()
    expect(choose('311-10', '')).toBeUndefined()
  })

  it('replaces a proper name only when the owner’s list says so', () => {
    expect(choose('شارع خالد بن الوليد', 'كرادة خارج')).toBe('كرادة خارج')
    expect(choose('شارع حيفا', 'شارع الاذاعة والتلفزيون')).toBeUndefined()
    // Another street with the same official name lies elsewhere and is not كرادة خارج.
    expect(choose('شارع خالد بن الوليد', 'شارع الجامعة')).toBeUndefined()
  })

  it('never brings back a name of the former regime', () => {
    expect(choose('', 'جسر صدام')).toBeUndefined()
    expect(choose('', 'جسر صدام;سريع الدورة')).toBe('سريع الدورة')
    for (const { spoken } of list.names) expect(spoken).not.toMatch(/صدام|عفلق/)
  })

  it('takes the English name along when the map has one', () => {
    const names = { ar: 'طريق عتبة بن غزوان للمرور السريع', second: 'سريع الدورة' }
    expect(chooseSpokenName({ ...names, secondEn: 'Dora Expressway;E5' }, list)?.en).toBe(
      'Dora Expressway',
    )
    expect(chooseSpokenName({ ...names, secondEn: '' }, list)?.en).toBeNull()
  })
})
