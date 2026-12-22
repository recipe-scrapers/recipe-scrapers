import { describe, expect, it } from 'bun:test'

import { RECIPE_SCHEMA_VERSION } from '../recipe-schema-version'
import { upgradeRecipeObject } from '../recipe-upgrade'

/** A record 3.x stored: schema '1.0.0', with its 0/0 default for no rating. */
const stored3x = { schemaVersion: '1.0.0', title: 'Rice', ratings: 0, ratingsCount: 0 }

describe('upgradeRecipeObject', () => {
  it.each([
    ['0 / 0, the 3.x default', 0, 0, null],
    ['a rating and its count', 4.5, 12, { value: 4.5, count: 12 }],
    [
      'a rating stored with a count of 0, which meant no count',
      4.6,
      0,
      { value: 4.6, count: null },
    ],
    ['a rating of 0 with a count', 0, 7, null],
  ])('turns a 3.x record with %s into one rating', (_case, ratings, ratingsCount, rating) => {
    expect(upgradeRecipeObject({ schemaVersion: '1.0.0', ratings, ratingsCount })).toEqual({
      schemaVersion: RECIPE_SCHEMA_VERSION,
      rating,
    })
  })

  it.each([
    ['a rating without a count', 4.3, null, { value: 4.3, count: null }],
    ['a count of 0 without a rating', null, 0, null],
    ['no rating', null, null, null],
  ])(
    'turns a release candidate record with %s into one rating',
    (_case, ratings, ratingsCount, rating) => {
      expect(upgradeRecipeObject({ schemaVersion: '2.0.0', ratings, ratingsCount })).toEqual({
        schemaVersion: RECIPE_SCHEMA_VERSION,
        rating,
      })
    },
  )

  it('keeps the rest of the record', () => {
    expect(upgradeRecipeObject(stored3x)).toEqual({
      schemaVersion: RECIPE_SCHEMA_VERSION,
      title: 'Rice',
      rating: null,
    })
  })

  it('leaves a current record unchanged', () => {
    const current = { schemaVersion: RECIPE_SCHEMA_VERSION, rating: { value: 4.5, count: 12 } }

    expect(upgradeRecipeObject(current)).toEqual(current)
  })

  it('reads a record without a version as current', () => {
    expect(upgradeRecipeObject({ rating: { value: 4.5, count: null } })).toEqual({
      schemaVersion: RECIPE_SCHEMA_VERSION,
      rating: { value: 4.5, count: null },
    })
  })

  it('converts the old rating fields of a record without a version, as raw 3.x output has', () => {
    expect(upgradeRecipeObject({ ratings: 4.6, ratingsCount: 0 })).toEqual({
      schemaVersion: RECIPE_SCHEMA_VERSION,
      rating: { value: 4.6, count: null },
    })
  })

  it('leaves an unknown or newer version for validation to reject', () => {
    const future = { schemaVersion: RECIPE_SCHEMA_VERSION + 1, ratings: 0, ratingsCount: 0 }
    const unknown = { schemaVersion: '9.0.0', ratings: 0, ratingsCount: 0 }

    expect(upgradeRecipeObject(future)).toBe(future)
    expect(upgradeRecipeObject(unknown)).toBe(unknown)
  })

  it('returns non-objects unchanged', () => {
    expect(upgradeRecipeObject(null)).toBeNull()
    expect(upgradeRecipeObject('recipe')).toBe('recipe')
  })

  it('does not change the record it is given', () => {
    const record = { ...stored3x }

    upgradeRecipeObject(record)

    expect(record).toEqual(stored3x)
  })

  it('gives the same result when applied twice', () => {
    const once = upgradeRecipeObject({ schemaVersion: '1.0.0', ratings: 4.6, ratingsCount: 0 })

    expect(upgradeRecipeObject(once)).toEqual(once)
  })
})
