import { describe, expect, it } from 'bun:test'

import { z } from 'zod'

import { upgradeRecipeObject } from '@/recipe-upgrade'

import {
  applyRecipeValidations,
  RECIPE_SCHEMA_VERSION,
  RecipeObjectBaseSchema,
  RecipeObjectSchema,
} from '../recipe.schema'

/** A recipe as 3.x stored it: schema 1.0.0, with its 0/0 ratings default. */
const stored3x = {
  schemaVersion: '1.0.0',
  host: 'example.com',
  title: 'Rice',
  author: 'Test Cook',
  canonicalUrl: 'https://example.com/rice',
  image: 'https://example.com/rice.jpg',
  yields: '2 servings',
  description: 'Simple rice.',
  ingredients: [{ name: null, items: [{ value: '1 cup rice' }] }],
  instructions: [{ name: null, items: [{ value: 'Simmer the rice.' }] }],
  totalTime: null,
  cookTime: null,
  prepTime: null,
  siteName: null,
  cookingMethod: null,
  ratings: 0,
  ratingsCount: 0,
}

describe('stored Recipe Objects from earlier schema versions', () => {
  it('upgrade a 3.x record with RecipeObjectSchema, ratings 0/0 becoming null', () => {
    const recipe = RecipeObjectSchema.parse(stored3x)

    expect(recipe.schemaVersion).toBe(RECIPE_SCHEMA_VERSION)
    expect(recipe.ratings).toBeNull()
    expect(recipe.ratingsCount).toBeNull()
  })

  it('upgrade with an app schema built on the base schema', () => {
    const StoredRecipeSchema = applyRecipeValidations(
      RecipeObjectBaseSchema.extend({ savedAt: z.string() }),
    )

    const recipe = StoredRecipeSchema.parse({ ...stored3x, savedAt: '2026-01-01' })

    expect(recipe.schemaVersion).toBe(RECIPE_SCHEMA_VERSION)
    expect(recipe.savedAt).toBe('2026-01-01')
    expect(recipe.ratings).toBeNull()
  })

  it('keep a rating 3.x stored with a count of 0, which meant no count', () => {
    const recipe = RecipeObjectSchema.parse({ ...stored3x, ratings: 4.6, ratingsCount: 0 })

    expect(recipe.ratings).toBe(4.6)
    expect(recipe.ratingsCount).toBeNull()
  })

  it('are accepted by the base schema alone, which upgrades their content after upgradeRecipeObject', () => {
    expect(RecipeObjectBaseSchema.parse(stored3x).schemaVersion).toBe(RECIPE_SCHEMA_VERSION)

    const recipe = RecipeObjectBaseSchema.parse(upgradeRecipeObject(stored3x))

    expect(recipe.ratings).toBeNull()
    expect(recipe.ratingsCount).toBeNull()
  })

  it('accept a 4.0.0 release candidate record, keeping its published count of 0', () => {
    const recipe = RecipeObjectSchema.parse({
      ...stored3x,
      schemaVersion: '2.0.0',
      ratings: null,
      ratingsCount: 0,
    })

    expect(recipe.schemaVersion).toBe(RECIPE_SCHEMA_VERSION)
    expect(recipe.ratingsCount).toBe(0)
  })

  it('reject a newer version instead of dropping fields they do not know', () => {
    const result = RecipeObjectSchema.safeParse({
      ...stored3x,
      schemaVersion: RECIPE_SCHEMA_VERSION + 1,
    })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toContain(
      'Schema version must be one this library can read',
    )
  })

  it('reject an unknown version', () => {
    expect(RecipeObjectSchema.safeParse({ ...stored3x, schemaVersion: '9.0.0' }).success).toBe(
      false,
    )
  })

  it('still reject a current record with a rating and a published count of 0', () => {
    const current = { ...stored3x, schemaVersion: RECIPE_SCHEMA_VERSION }

    expect(
      RecipeObjectSchema.safeParse({ ...current, ratings: 4.5, ratingsCount: 0 }).success,
    ).toBe(false)
  })
})
