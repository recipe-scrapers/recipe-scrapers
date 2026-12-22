import { describe, expect, expectTypeOf, it } from 'bun:test'

import {
  type FallbackField,
  getScraper,
  type RecipeResult,
  type ScrapeRecipeOptions,
  scrapeRecipe,
} from '@/index'
import { applyRecipeValidations, recipeObjectBaseSchemaWith } from '@/schemas/recipe.schema'
import type { RecipeObject, RecipeObjectWith } from '@/types/recipe.interface'

const URL = 'https://example.com/rice'
const HTML = `<script type="application/ld+json">${JSON.stringify({
  '@type': 'Recipe',
  name: 'Rice',
  image: 'https://example.com/rice.jpg',
  recipeIngredient: ['1 cup rice'],
  recipeInstructions: ['Simmer the rice.'],
})}</script>`

// `tsc` checks the expectTypeOf assertions and the @ts-expect-error lines.
describe('results typed by their options', () => {
  it('types each field with a text fallback as a string', async () => {
    const recipe = await scrapeRecipe(HTML, URL, {
      fallbackAuthor: 'Unknown',
      fallbackDescription: (title) => `${title} recipe`,
      fallbackLanguage: 'en',
      fallbackYield: '4 servings',
    })

    expectTypeOf(recipe).toEqualTypeOf<
      RecipeObjectWith<'author' | 'description' | 'language' | 'yields'>
    >()
    expect(recipe).toMatchObject({
      author: 'Unknown',
      description: 'Rice recipe',
      language: 'en',
      yields: '4 servings',
    })
  })

  it('narrows only the fields that have a fallback', async () => {
    const recipe = await scrapeRecipe(HTML, URL, { fallbackYield: '4 servings' })

    expectTypeOf(recipe.yields).toEqualTypeOf<string>()
    expectTypeOf(recipe.author).toEqualTypeOf<string | null>()
    expect(recipe.author).toBeNull()
  })

  it('narrows a safe result, and a function that handles a missing site name', async () => {
    const result = await scrapeRecipe(HTML, URL, {
      safeParse: true,
      fallbackAuthor: (siteName) => siteName ?? 'Unknown',
    })

    if (!result.success) throw new Error('Expected success')
    expectTypeOf(result.data.author).toEqualTypeOf<string>()
    expectTypeOf(result.filledByFallback).toEqualTypeOf<FallbackField[]>()
    expect(result.data.author).toBe('Unknown')
    expect(result.filledByFallback).toEqual(['author'])
  })

  it('narrows parse() and safeParse() on a scraper from getScraper', async () => {
    const Scraper = getScraper(URL, { wildMode: true })
    const scraper = new Scraper(HTML, URL, { fallbackAuthor: 'Unknown' })
    const recipe = await scraper.parse()
    const result = await scraper.safeParse()

    if (!result.success) throw new Error('Expected success')
    expectTypeOf(recipe).toEqualTypeOf<RecipeObjectWith<'author'>>()
    expectTypeOf(result.data).toEqualTypeOf<RecipeObjectWith<'author'>>()
    expectTypeOf(await new Scraper(HTML, URL).parse()).toEqualTypeOf<RecipeObject>()
    expect(recipe.author).toBe('Unknown')
  })

  it('does not narrow when text is not guaranteed', async () => {
    const recipe = await scrapeRecipe(HTML, URL, { fallbackAuthor: (siteName) => siteName })
    const options: ScrapeRecipeOptions = { fallbackAuthor: 'Unknown' }

    expectTypeOf(recipe.author).toEqualTypeOf<string | null>()
    expectTypeOf(await scrapeRecipe(HTML, URL, options)).toEqualTypeOf<RecipeObject>()
    expectTypeOf(await scrapeRecipe(HTML, URL)).toEqualTypeOf<RecipeObject>()
    expectTypeOf<RecipeResult<{ fallbackAuthor?: string }>>().toEqualTypeOf<RecipeObject>()
    expectTypeOf<
      RecipeResult<{ fallbackAuthor: string | undefined }>
    >().toEqualTypeOf<RecipeObject>()
    expectTypeOf<
      RecipeResult<{ fallbackAuthor: string } | { fallbackYield: string }>['author']
    >().toEqualTypeOf<string | null>()
    expect(recipe.author).toBeNull()
  })

  it("gives a custom schema's own output type", async () => {
    const schema = applyRecipeValidations(recipeObjectBaseSchemaWith(['author']))
    const recipe = await scrapeRecipe(HTML, URL, { fallbackAuthor: 'Unknown', schema })
    const failed = await scrapeRecipe(HTML, URL, { safeParse: true, schema })

    expectTypeOf(recipe).toEqualTypeOf<RecipeObjectWith<'author'>>()
    expectTypeOf<
      RecipeResult<{ fallbackYield: string; schema: typeof schema }>['yields']
    >().toEqualTypeOf<string | null>()
    expectTypeOf<
      RecipeResult<{ fallbackYield: string; schema?: typeof schema }>
    >().toEqualTypeOf<RecipeObject>()
    expect(recipe.author).toBe('Unknown')
    expect(failed).toMatchObject({
      success: false,
      error: { code: 'validation_failed', issues: [{ path: ['author'] }] },
    })
  })

  it('still rejects an unknown option', () => {
    const Scraper = getScraper(URL, { wildMode: true })

    // @ts-expect-error -- misspelled option
    const parse = () => scrapeRecipe(HTML, URL, { fallbackAutor: 'x', fallbackYield: 'y' })
    // @ts-expect-error -- misspelled option
    const construct = () => new Scraper(HTML, URL, { fallbackAutor: 'x', fallbackYield: 'y' })

    expect([parse, construct]).toHaveLength(2)
  })
})
