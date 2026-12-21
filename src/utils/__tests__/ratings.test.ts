import { describe, expect, it } from 'bun:test'

import { reconcileRecipeRatings } from '../ratings'

describe('reconcileRecipeRatings', () => {
  it('keeps a rating that has a count', () => {
    expect(reconcileRecipeRatings({ ratings: 4.5, ratingsCount: 12 })).toEqual({
      ratings: 4.5,
      ratingsCount: 12,
    })
  })

  it('keeps a rating published without a count', () => {
    expect(reconcileRecipeRatings({ ratings: 4.65, ratingsCount: null })).toEqual({
      ratings: 4.65,
      ratingsCount: null,
    })
  })

  it('keeps an unrated recipe unchanged', () => {
    expect(reconcileRecipeRatings({ ratings: null, ratingsCount: null })).toEqual({
      ratings: null,
      ratingsCount: null,
    })
  })

  it('drops a placeholder rating published with a count of 0, keeping the count', () => {
    expect(reconcileRecipeRatings({ ratings: 4, ratingsCount: 0 })).toEqual({
      ratings: null,
      ratingsCount: 0,
    })
  })
})
