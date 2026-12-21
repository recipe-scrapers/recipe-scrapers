import { describe, expect, it } from 'bun:test'

import type { StandardSchemaV1 } from '@standard-schema/spec'

import { loadDefaultRecipeSchema, type RecipeSchema } from '../default-schema'
import { DefaultSchemaUnavailableException } from '../exceptions'
import { GenericScraper } from '../scrapers/generic'
import type { RecipeObject } from '../types/recipe.interface'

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

const URL = 'https://example.com/rice'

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

  protected override getSchema(): Promise<RecipeSchema> {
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

  it('rethrows other import failures unchanged', async () => {
    const failure = new SyntaxError('Unexpected token')

    await expect(loadDefaultRecipeSchema(() => Promise.reject(failure))).rejects.toBe(failure)
  })
})

describe('validation without Zod', () => {
  it('validates with a caller schema without loading the default', async () => {
    const scraper = new ScraperWithoutZod(HTML, URL, { schema: acceptAll })

    const recipe = await scraper.parse()

    expect(recipe.title).toBe('Rice')
    expect(scraper.defaultSchemaRequested).toBe(false)
  })

  it('throws the missing-Zod error from parse() without a caller schema', async () => {
    const scraper = new ScraperWithoutZod(HTML, URL)

    await expect(scraper.parse()).rejects.toBeInstanceOf(DefaultSchemaUnavailableException)
  })

  it('throws the missing-Zod error from safeParse() instead of reporting a page failure', async () => {
    const scraper = new ScraperWithoutZod(HTML, URL)

    await expect(scraper.safeParse()).rejects.toBeInstanceOf(DefaultSchemaUnavailableException)
  })

  it('still extracts with toRecipeObject() without any validator', async () => {
    const recipe = await new ScraperWithoutZod(HTML, URL).toRecipeObject()

    expect(recipe.title).toBe('Rice')
  })
})
