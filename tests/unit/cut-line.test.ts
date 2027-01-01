import { expect, it } from 'vitest'
import { cutLine, type NamedLine } from '../../data-pipeline/lib/cut-line.ts'

const line: NamedLine = {
  refs: ['a', 'b', 'c'],
  points: [
    [0, 0],
    [30, 40],
    [30, 90],
  ],
}

it('cuts a road into two pieces that stay joined', () => {
  const [first, rest] = cutLine(line, 60, 'new')
  expect(first).toEqual({
    refs: ['a', 'b', 'new'],
    points: [
      [0, 0],
      [30, 40],
      [30, 50],
    ],
  })
  expect(rest).toEqual({
    refs: ['new', 'c'],
    points: [
      [30, 50],
      [30, 90],
    ],
  })
})

it('says when the road is too short, or when it would leave an empty piece', () => {
  expect(() => cutLine(line, 100, 'new')).toThrow(/no place to cut/)
  expect(() => cutLine(line, 0, 'new')).toThrow(/no place to cut/)
})
