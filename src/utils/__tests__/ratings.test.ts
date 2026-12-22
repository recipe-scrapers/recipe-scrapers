import { describe, expect, it } from 'bun:test'

import { createRating } from '../ratings'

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
