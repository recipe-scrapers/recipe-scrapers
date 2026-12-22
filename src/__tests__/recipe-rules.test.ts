import { describe, expect, it } from 'bun:test'

import type { StandardSchemaV1 } from '@standard-schema/spec'

import { ValidationException } from '../exceptions'
import { fillTotalTime, hasConsistentTimes, INCONSISTENT_TIMES_ISSUE } from '../recipe-rules'
import { GenericScraper } from '../scrapers/generic'
import type { RecipeObject } from '../types/recipe.interface'
import type { ScraperOptions } from '../types/scraper.interface'

/** Total, cook and prep times, typed as a Recipe Object's. */
const times = (totalTime: number | null, cookTime: number | null, prepTime: number | null) => ({
  totalTime,
  cookTime,
  prepTime,
})

describe('fillTotalTime', () => {
  it('fills only a missing total, and only when cook and prep time are known', () => {
    expect(fillTotalTime(times(null, 20, 10))).toEqual(times(30, 20, 10))
    expect(fillTotalTime(times(45, 20, 10))).toEqual(times(45, 20, 10))
    expect(fillTotalTime(times(null, 20, null))).toEqual(times(null, 20, null))
  })

  it('does not change the object it is given', () => {
    const recipe = times(null, 20, 10)

    fillTotalTime(recipe)

    expect(recipe.totalTime).toBeNull()
  })
})

describe('hasConsistentTimes', () => {
  it('rejects only a known total shorter than cook plus prep', () => {
    expect(hasConsistentTimes(times(25, 20, 10))).toBe(false)
    expect(hasConsistentTimes(times(30, 20, 10))).toBe(true)
    expect(hasConsistentTimes(times(null, 20, 10))).toBe(true)
    expect(hasConsistentTimes(times(5, 20, null))).toBe(true)
  })
})

const URL = 'https://example.com/rice'
const page = (published: Record<string, unknown> = {}) =>
  `<script type="application/ld+json">${JSON.stringify({
    '@type': 'Recipe',
    name: 'Rice',
    image: 'https://example.com/rice.jpg',
    recipeIngredient: ['1 cup rice'],
    recipeInstructions: ['Simmer the rice.'],
    ...published,
  })}</script>`

/** A schema from "another library" that checks nothing itself. */
const acceptAll: StandardSchemaV1<unknown, RecipeObject> = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate: (value) => ({ value: value as RecipeObject }),
  },
}

/** A Scraper whose extracted recipe has a total shorter than cook plus prep. */
class InconsistentTimesScraper extends GenericScraper {
  constructor(options: ScraperOptions = {}) {
    super(page(), URL, options)
  }

  override async toRecipeObject() {
    return { ...(await super.toRecipeObject()), ...times(25, 20, 10) }
  }
}

/** A Scraper whose default schema can't be loaded, as when Zod isn't installed. */
class ScraperWithoutZod extends GenericScraper {
  protected override getSchema(): Promise<never> {
    return Promise.reject(new Error("Cannot find package 'zod'"))
  }
}

describe('parse() and safeParse() with any schema', () => {
  it('fills the total time, also in toRecipeObject()', async () => {
    const html = page({ cookTime: 'PT20M', prepTime: 'PT10M' })
    const scraper = new GenericScraper(html, URL, { schema: acceptAll })

    expect((await scraper.toRecipeObject()).totalTime).toBe(30)
    expect((await scraper.parse()).totalTime).toBe(30)
  })

  it.each([
    ['a caller schema', { schema: acceptAll }],
    ['the default schema', {}],
  ])('reports inconsistent times once with %s', async (_name, options) => {
    const scraper = new InconsistentTimesScraper(options)
    const result = await scraper.safeParse()

    if (result.success) throw new Error('Expected a failure')
    expect(result.error.code).toBe('validation_failed')
    expect(result.error.issues).toHaveLength(1)
    expect(result.error.issues[0]).toMatchObject(INCONSISTENT_TIMES_ISSUE)
    await expect(scraper.parse()).rejects.toBeInstanceOf(ValidationException)
  })

  it('does not load the default schema when the caller passes one', async () => {
    const scraper = new ScraperWithoutZod(page(), URL, { schema: acceptAll })

    expect((await scraper.parse()).title).toBe('Rice')
  })

  it('throws setup errors from safeParse() instead of failing the page', async () => {
    const notASchema = { schema: {} } as ScraperOptions

    await expect(new ScraperWithoutZod(page(), URL).safeParse()).rejects.toThrow('zod')
    await expect(new GenericScraper(page(), URL, notASchema).safeParse()).rejects.toThrow(
      'Standard Schema',
    )
  })
})
