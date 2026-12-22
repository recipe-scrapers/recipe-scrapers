import { describe, expect, it } from 'bun:test'

import type { StandardSchemaV1 } from '@standard-schema/spec'

import { loadDefaultRecipeSchema } from '../default-schema'
import { DefaultSchemaUnavailableException } from '../exceptions'
import { GenericScraper } from '../scrapers/generic'
import type { RecipeObject } from '../types/recipe.interface'
import type { RecipeValidationSchema } from '../types/scraper.interface'

const HTML = `
  <html><head>
    <script type="application/ld+json">{
      "@type": "Recipe",
      "name": "Rice",
      "image": "https://example.com/rice.jpg",
      "recipeIngredient": ["1 cup rice"],
      "recipeInstructions": ["Simmer the rice."]
    }</script>
  </head></html>
`

const PAGE_URL = 'https://example.com/rice'

/** How Node and Bun report a package that is not installed. */
const zodNotFound = () =>
  Promise.reject(new Error("Cannot find package 'zod' imported from /app/dist/recipe.schema.mjs"))

/** A Standard Schema from "another library" that accepts any recipe. */
const acceptAll: StandardSchemaV1<unknown, RecipeObject> = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate: (value) => ({ value: value as RecipeObject }),
  },
}

/** A Scraper whose default schema load fails as if Zod were not installed. */
class ScraperWithoutZod extends GenericScraper {
  defaultSchemaRequested = false

  protected override getSchema(): Promise<RecipeValidationSchema> {
    this.defaultSchemaRequested = true
    return loadDefaultRecipeSchema(zodNotFound)
  }
}

describe('loadDefaultRecipeSchema', () => {
  it('loads the Zod Recipe Object schema', async () => {
    const schema = await loadDefaultRecipeSchema()

    expect(schema['~standard'].vendor).toBe('zod')
  })

  it('explains how to fix a missing zod package', async () => {
    const error = await loadDefaultRecipeSchema(zodNotFound).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(DefaultSchemaUnavailableException)
    expect(String(error)).toContain('npm install zod')
    expect(String(error)).toContain('`schema` option')
  })

  it.each([
    [
      'Chrome',
      'Failed to resolve module specifier "zod". Relative references must start with "/".',
    ],
    [
      'Firefox',
      'The specifier \u201czod\u201d was a bare specifier, but was not remapped to anything.',
    ],
    ['Safari', "Module name, 'zod' does not resolve to a valid URL."],
    ['a bundler', "Cannot find module 'zod'"],
  ])('recognizes a missing zod package in %s', async (_runtime, message) => {
    const error = await loadDefaultRecipeSchema(() => Promise.reject(new TypeError(message))).catch(
      (caught: unknown) => caught,
    )

    expect(error).toBeInstanceOf(DefaultSchemaUnavailableException)
  })

  it('rethrows other import failures unchanged', async () => {
    const failure = new SyntaxError('Unexpected token')

    await expect(loadDefaultRecipeSchema(() => Promise.reject(failure))).rejects.toBe(failure)
  })
})

describe('validation without Zod', () => {
  it('validates with a caller schema without loading the default', async () => {
    const scraper = new ScraperWithoutZod(HTML, PAGE_URL, { schema: acceptAll })

    const recipe = await scraper.parse()

    expect(recipe.title).toBe('Rice')
    expect(scraper.defaultSchemaRequested).toBe(false)
  })

  it('throws the missing-Zod error from parse() without a caller schema', async () => {
    const scraper = new ScraperWithoutZod(HTML, PAGE_URL)

    await expect(scraper.parse()).rejects.toBeInstanceOf(DefaultSchemaUnavailableException)
  })

  it('throws the missing-Zod error from safeParse() instead of reporting a page failure', async () => {
    const scraper = new ScraperWithoutZod(HTML, PAGE_URL)

    await expect(scraper.safeParse()).rejects.toBeInstanceOf(DefaultSchemaUnavailableException)
  })

  it('still extracts with toRecipeObject() without any validator', async () => {
    const recipe = await new ScraperWithoutZod(HTML, PAGE_URL).toRecipeObject()

    expect(recipe.title).toBe('Rice')
  })
})
