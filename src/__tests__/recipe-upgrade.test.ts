import { describe, expect, it } from 'bun:test'

import { RECIPE_SCHEMA_VERSION } from '../recipe-schema-version'
import { upgradeRecipeObject } from '../recipe-upgrade'

/** The ratings 3.x wrote when a Recipe Page published none. */
const stored3x = { schemaVersion: '1.0.0', title: 'Rice', ratings: 0, ratingsCount: 0 }

describe('upgradeRecipeObject', () => {
  it('upgrades a 1.0.0 record, turning its 0/0 ratings default into null', () => {
    expect(upgradeRecipeObject(stored3x)).toEqual({
      schemaVersion: RECIPE_SCHEMA_VERSION,
      title: 'Rice',
      ratings: null,
      ratingsCount: null,
    })
  })

  it('keeps a rating 3.x stored with a count of 0, which meant no count', () => {
    expect(upgradeRecipeObject({ schemaVersion: '1.0.0', ratings: 4.6, ratingsCount: 0 })).toEqual({
      schemaVersion: RECIPE_SCHEMA_VERSION,
      ratings: 4.6,
      ratingsCount: null,
    })
  })

  it('reads a 0 rating as none in a current record too, keeping its published count', () => {
    expect(
      upgradeRecipeObject({ schemaVersion: RECIPE_SCHEMA_VERSION, ratings: 0, ratingsCount: 0 }),
    ).toEqual({ schemaVersion: RECIPE_SCHEMA_VERSION, ratings: null, ratingsCount: 0 })
  })

  it('keeps real ratings', () => {
    expect(upgradeRecipeObject({ schemaVersion: '1.0.0', ratings: 4.5, ratingsCount: 12 })).toEqual(
      { schemaVersion: RECIPE_SCHEMA_VERSION, ratings: 4.5, ratingsCount: 12 },
    )
  })

  it('treats a 0 rating as no rating, keeping a published count', () => {
    expect(upgradeRecipeObject({ schemaVersion: '1.0.0', ratings: 0, ratingsCount: 7 })).toEqual({
      schemaVersion: RECIPE_SCHEMA_VERSION,
      ratings: null,
      ratingsCount: 7,
    })
  })

  it('leaves a current record unchanged, including a published count of 0', () => {
    const current = { schemaVersion: RECIPE_SCHEMA_VERSION, ratings: null, ratingsCount: 0 }

    expect(upgradeRecipeObject(current)).toEqual(current)
  })

  it('reads a record without a version as current, as unvalidated 4.x output is', () => {
    expect(upgradeRecipeObject({ ratings: 0, ratingsCount: 0 })).toEqual({
      schemaVersion: RECIPE_SCHEMA_VERSION,
      ratings: null,
      ratingsCount: 0,
    })
    expect(upgradeRecipeObject({ ratings: null, ratingsCount: 0 })).toEqual({
      schemaVersion: RECIPE_SCHEMA_VERSION,
      ratings: null,
      ratingsCount: 0,
    })
  })

  it('leaves an unknown version for validation to reject', () => {
    const future = { schemaVersion: '9.0.0', ratings: 0, ratingsCount: 0 }

    expect(upgradeRecipeObject(future)).toBe(future)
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
})
