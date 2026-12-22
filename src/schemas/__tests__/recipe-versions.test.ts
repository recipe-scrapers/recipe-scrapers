import { describe, expect, it } from 'bun:test'

import { z } from 'zod'

import { upgradeRecipeObject } from '@/recipe-upgrade'
import { GenericScraper } from '@/scrapers/generic'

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
    expect(recipe.rating).toBeNull()
  })

  it('upgrade with an app schema built on the base schema', () => {
    const StoredRecipeSchema = applyRecipeValidations(
      RecipeObjectBaseSchema.extend({ savedAt: z.string() }),
    )

    const recipe = StoredRecipeSchema.parse({ ...stored3x, savedAt: '2026-01-01' })

    expect(recipe.schemaVersion).toBe(RECIPE_SCHEMA_VERSION)
    expect(recipe.savedAt).toBe('2026-01-01')
    expect(recipe.rating).toBeNull()
  })

  it('keep a rating 3.x stored with a count of 0, which meant no count', () => {
    const recipe = RecipeObjectSchema.parse({ ...stored3x, ratings: 4.6, ratingsCount: 0 })

    expect(recipe.rating).toEqual({ value: 4.6, count: null })
  })

  it('are rejected by the base schema alone, which would strip their old fields', () => {
    const result = RecipeObjectBaseSchema.safeParse({ ...stored3x, ratings: 4.6, ratingsCount: 12 })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toContain('must be upgraded to 3 first')
  })

  it('are accepted by the base schema once upgradeRecipeObject has upgraded them', () => {
    const recipe = RecipeObjectBaseSchema.parse(
      upgradeRecipeObject({ ...stored3x, ratings: 4.6, ratingsCount: 12 }),
    )

    expect(recipe.schemaVersion).toBe(RECIPE_SCHEMA_VERSION)
    expect(recipe.rating).toEqual({ value: 4.6, count: 12 })
  })

  it('are read as current by the base schema when they have no version', async () => {
    const schema = RecipeObjectBaseSchema.extend({ tags: z.array(z.string()).default([]) })
    const html = `<script type="application/ld+json">${JSON.stringify({
      '@type': 'Recipe',
      name: 'Rice',
      image: 'https://example.com/rice.jpg',
      recipeIngredient: ['1 cup rice'],
      recipeInstructions: ['Simmer the rice.'],
    })}</script>`

    // What a Scraper validates has no version yet.
    const recipe = await new GenericScraper(html, 'https://example.com/rice', { schema }).parse()

    expect(recipe.schemaVersion).toBe(RECIPE_SCHEMA_VERSION)
  })

  it('accept a 4.0.0 release candidate record, whose count of 0 without a rating is no rating', () => {
    const recipe = RecipeObjectSchema.parse({
      ...stored3x,
      schemaVersion: '2.0.0',
      ratings: null,
      ratingsCount: 0,
    })

    expect(recipe.schemaVersion).toBe(RECIPE_SCHEMA_VERSION)
    expect(recipe.rating).toBeNull()
  })

  it('upgrade a release candidate rating published without a count', () => {
    const recipe = RecipeObjectSchema.parse({
      ...stored3x,
      schemaVersion: '2.0.0',
      ratings: 4.3,
      ratingsCount: null,
    })

    expect(recipe.rating).toEqual({ value: 4.3, count: null })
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

  it('reject a current record whose rating has a count of 0', () => {
    const { ratings: _ratings, ratingsCount: _ratingsCount, ...rest } = stored3x
    const current = {
      ...rest,
      schemaVersion: RECIPE_SCHEMA_VERSION,
      rating: { value: 4.5, count: 0 },
    }

    expect(RecipeObjectSchema.safeParse(current).success).toBe(false)
  })
})
