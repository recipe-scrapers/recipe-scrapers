import { describe, expect, it } from 'bun:test'

import { createRating, parseAverage, parseCount } from '../ratings'

describe('parseAverage', () => {
  it.each([
    ['4.7', 4.7],
    ['4,7', 4.7],
    ['4.667', 4.667],
    ['4,667', 4.667],
    ['4.5 out of 5', 4.5],
    ['4,5/5', 4.5],
    ['97,9', 97.9],
    ['.5', 0.5],
    ['5 100 votes', 5],
    ['5', 5],
  ])('reads "%s"', (text, value) => {
    expect(parseAverage(text)).toBe(value)
  })

  it('is NaN when the text does not start with a number', () => {
    expect(parseAverage('')).toBeNaN()
    expect(parseAverage('none')).toBeNaN()
  })
})

describe('parseCount', () => {
  it.each([
    ['1234', 1234],
    ['1,234', 1234],
    ['1.234', 1234],
    ['1 234 avis', 1234],
    ["1'234", 1234],
    ['1\u2019234\u2019567', 1_234_567],
    ['1.234.567', 1_234_567],
    ['12.0', 12],
    ['0', 0],
  ])('reads "%s"', (text, count) => {
    expect(parseCount(text)).toBe(count)
  })

  it('is NaN when the text does not start with a number', () => {
    expect(parseCount('no votes')).toBeNaN()
  })
})

describe('createRating', () => {
  it('keeps an average and its count', () => {
    expect(createRating(4.5, 12)).toEqual({ value: 4.5, count: 12 })
  })

  it('keeps an average published without a count', () => {
    expect(createRating(4.65, null)).toEqual({ value: 4.65, count: null })
    expect(createRating(4.65, undefined)).toEqual({ value: 4.65, count: null })
  })

  it('reports no rating without an average, or with an average of 0', () => {
    expect(createRating(null, 12)).toBeNull()
    expect(createRating(0, 12)).toBeNull()
    expect(createRating(Number.NaN, 12)).toBeNull()
  })

  it('reports no rating for an average published with a count of 0, a placeholder', () => {
    expect(createRating(4, 0)).toBeNull()
  })

  it('drops a count that is not a positive number', () => {
    expect(createRating(4, -1)).toEqual({ value: 4, count: null })
    expect(createRating(4, Number.NaN)).toEqual({ value: 4, count: null })
  })
})
