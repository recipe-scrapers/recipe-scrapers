import { describe, expect, expectTypeOf, it } from 'bun:test'

import { z } from 'zod'

import { applyRecipeValidations, recipeObjectBaseSchemaWith } from '@/schemas/recipe.schema'
import type { CallerFallbackField, RecipeObject, RecipeObjectWith } from '@/types/recipe.interface'

const RECIPE = {
  host: 'example.com',
  title: 'Rice',
  author: 'Ann',
  yields: '4 servings',
  ingredients: [{ name: null, items: [{ value: '1 cup rice' }] }],
  instructions: [{ name: null, items: [{ value: 'Simmer the rice.' }] }],
  canonicalUrl: 'https://example.com/rice',
  image: 'https://example.com/rice.jpg',
  totalTime: null,
  cookTime: 20,
  prepTime: 5,
  siteName: null,
  cookingMethod: null,
}

describe('recipeObjectBaseSchemaWith', () => {
  const StoredRecipeSchema = applyRecipeValidations(
    recipeObjectBaseSchemaWith(['author', 'yields']),
  )

  it('requires the chosen fields and types them as strings', () => {
    expectTypeOf<z.output<typeof StoredRecipeSchema>>().toEqualTypeOf<
      RecipeObjectWith<'author' | 'yields'>
    >()

    const { author: _, ...withoutAuthor } = RECIPE

    expect(StoredRecipeSchema.parse(RECIPE)).toMatchObject({ author: 'Ann', description: null })
    expect(StoredRecipeSchema.safeParse({ ...RECIPE, yields: null }).error?.issues).toMatchObject([
      { path: ['yields'], message: 'Yields must be a string' },
    ])
    expect(StoredRecipeSchema.safeParse(withoutAuthor).error?.issues).toMatchObject([
      { path: ['author'] },
    ])
  })

  it('keeps the recipe validations and upgrades older records', () => {
    expect(StoredRecipeSchema.parse(RECIPE).totalTime).toBe(25)
    expect(StoredRecipeSchema.safeParse({ ...RECIPE, totalTime: 10 }).error?.issues).toMatchObject([
      { path: ['totalTime'] },
    ])
    expect(
      StoredRecipeSchema.parse({
        ...RECIPE,
        schemaVersion: '1.0.0',
        ratings: 4.6,
        ratingsCount: 12,
      }),
    ).toMatchObject({ schemaVersion: 3, rating: { value: 4.6, count: 12 } })
  })

  it('types every combination of fields', () => {
    const none = recipeObjectBaseSchemaWith([])
    const one = recipeObjectBaseSchemaWith(['yields'])
    const all = recipeObjectBaseSchemaWith(['author', 'description', 'language', 'yields'])

    expectTypeOf<z.output<typeof none>>().toEqualTypeOf<RecipeObject>()
    expectTypeOf<z.output<typeof one>>().toEqualTypeOf<RecipeObjectWith<'yields'>>()
    expectTypeOf<z.output<typeof all>>().toEqualTypeOf<RecipeObjectWith<CallerFallbackField>>()
    expect(all.safeParse(RECIPE).error?.issues.map(({ path }) => path[0])).toEqual([
      'description',
      'language',
    ])
  })

  it('leaves fields nullable when the list might not contain them', () => {
    const listed: CallerFallbackField[] = ['author']
    const plainArray = recipeObjectBaseSchemaWith(listed)
    const constant = recipeObjectBaseSchemaWith(['author', 'yields'] as const)
    const either = (field: 'author' | 'yields') => recipeObjectBaseSchemaWith([field, 'language'])
    const eitherList = (fields: ['author'] | ['author', 'yields']) =>
      recipeObjectBaseSchemaWith(fields)

    expectTypeOf<z.output<typeof plainArray>>().toEqualTypeOf<RecipeObject>()
    expectTypeOf<z.output<typeof constant>>().toEqualTypeOf<RecipeObjectWith<'author' | 'yields'>>()
    expectTypeOf<z.output<ReturnType<typeof either>>>().toEqualTypeOf<
      RecipeObjectWith<'language'>
    >()
    expectTypeOf<z.output<ReturnType<typeof eitherList>>>().toEqualTypeOf<
      RecipeObjectWith<'author'>
    >()
    // The listed fields are still required at runtime.
    expect(plainArray.shape.author.safeParse(null).success).toBe(false)
    expect(plainArray.shape.yields.safeParse(null).success).toBe(true)
  })

  it('can be extended with custom fields', () => {
    const schema = applyRecipeValidations(
      recipeObjectBaseSchemaWith(['author', 'yields']).extend({ tags: z.array(z.string()) }),
    )
    const recipe = schema.parse({ ...RECIPE, tags: ['easy'] })

    expectTypeOf(recipe.author).toEqualTypeOf<string>()
    expectTypeOf(recipe.yields).toEqualTypeOf<string>()
    expectTypeOf(recipe.tags).toEqualTypeOf<string[]>()
    expect(recipe.tags).toEqual(['easy'])
  })
})
