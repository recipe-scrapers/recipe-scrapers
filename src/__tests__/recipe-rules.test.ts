import { describe, expect, it } from 'bun:test'

import { AbstractScraper, type ScraperExtractors } from '../abstract-scraper'
import { ValidationException } from '../exceptions'
import { checkRecipeRules, fillTotalTime } from '../recipe-rules'
import { GenericScraper } from '../scrapers/generic'
import type { RecipeObject } from '../types/recipe.interface'
import type { RecipeValidationSchema, ScraperOptions } from '../types/scraper.interface'

/** Total, cook and prep times, typed as a Recipe Object's. */
const times = (totalTime: number | null, cookTime: number | null, prepTime: number | null) => ({
  totalTime,
  cookTime,
  prepTime,
})

describe('fillTotalTime', () => {
  it('fills a missing total from cook and prep time', () => {
    expect(fillTotalTime(times(null, 20, 10)).totalTime).toBe(30)
  })

  it('keeps a published total', () => {
    expect(fillTotalTime(times(45, 20, 10)).totalTime).toBe(45)
  })

  it('leaves the total missing when cook or prep time is missing', () => {
    expect(fillTotalTime(times(null, 20, null)).totalTime).toBeNull()
  })

  it('gives the same result when applied twice', () => {
    const once = fillTotalTime(times(null, 20, 10))

    expect(fillTotalTime(once)).toEqual(once)
  })

  it('does not change the recipe it is given', () => {
    const recipe = times(null, 20, 10)

    fillTotalTime(recipe)

    expect(recipe.totalTime).toBeNull()
  })
})

describe('checkRecipeRules', () => {
  const consistent = {
    totalTime: 30,
    cookTime: 20,
    prepTime: 10,
    ratings: 4.5,
    ratingsCount: 12,
  }

  it('reports nothing for a consistent recipe', () => {
    expect(checkRecipeRules(consistent)).toEqual([])
  })

  it('reports a total shorter than cook plus prep time', () => {
    expect(checkRecipeRules({ ...consistent, totalTime: 25 })).toEqual([
      {
        message: 'Total time should be at least the sum of cook time and prep time',
        path: ['totalTime'],
      },
    ])
  })

  it('reports a rating published with a ratings count of 0', () => {
    expect(checkRecipeRules({ ...consistent, ratingsCount: 0 })).toEqual([
      { message: 'Ratings must be null when the ratings count is 0', path: ['ratings'] },
    ])
  })

  it('accepts a rating without a count, and a count of 0 without a rating', () => {
    expect(checkRecipeRules({ ...consistent, ratingsCount: null })).toEqual([])
    expect(checkRecipeRules({ ...consistent, ratings: null, ratingsCount: 0 })).toEqual([])
  })
})

const HTML = `
  <script type="application/ld+json">{
    "@type": "Recipe",
    "name": "Rice",
    "image": "https://example.com/rice.jpg",
    "recipeIngredient": ["1 cup rice"],
    "recipeInstructions": ["Simmer the rice."]
  }</script>
`

/** A Standard Schema from "another library" that checks shape only. */
const shapeOnly: RecipeValidationSchema = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate: (value) => ({ value: value as RecipeObject }),
  },
}

/** A Scraper whose extracted Recipe Object is changed before validation. */
class ChangedRecipeScraper extends GenericScraper {
  constructor(
    private readonly changes: Partial<RecipeObject>,
    options: ScraperOptions = {},
  ) {
    super(HTML, 'https://example.com/rice', options)
  }

  override async toRecipeObject() {
    return { ...(await super.toRecipeObject()), ...this.changes }
  }
}

describe('recipe-level rules in parse() and safeParse()', () => {
  it('fills the total time with a caller schema', async () => {
    const recipe = await new ChangedRecipeScraper(
      { totalTime: null, cookTime: 20, prepTime: 10 },
      { schema: shapeOnly },
    ).parse()

    expect(recipe.totalTime).toBe(30)
  })

  it('applies both consistency rules with a caller schema', async () => {
    const result = await new ChangedRecipeScraper(
      { totalTime: 25, cookTime: 20, prepTime: 10, ratings: 4, ratingsCount: 0 },
      { schema: shapeOnly },
    ).safeParse()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.code).toBe('validation_failed')
      expect(result.error.issues.map((issue) => issue.path)).toEqual([['totalTime'], ['ratings']])
    }
  })

  it('reports a broken rule once with the default schema', async () => {
    const result = await new ChangedRecipeScraper({
      totalTime: 25,
      cookTime: 20,
      prepTime: 10,
    }).safeParse()

    expect(result.success).toBe(false)
    if (!result.success) {
      const totalTimeIssues = result.error.issues.filter((issue) => issue.path?.[0] === 'totalTime')
      expect(totalTimeIssues).toHaveLength(1)
    }
  })

  it('throws the rule failure from parse() as a ValidationException', async () => {
    const scraper = new ChangedRecipeScraper({ ratings: 4, ratingsCount: 0 }, { schema: shapeOnly })

    await expect(scraper.parse()).rejects.toBeInstanceOf(ValidationException)
  })
})

/** A Scraper that reads cook and prep time from the page; nothing publishes a total. */
class PageTimesScraper extends AbstractScraper {
  static host() {
    return 'example.com'
  }

  protected override readonly extractors = {
    cookTime: () => 20,
    prepTime: () => 10,
  } satisfies ScraperExtractors
}

describe('toRecipeObject()', () => {
  it('fills a missing total time, agreeing with parse()', async () => {
    const scraper = new PageTimesScraper(HTML, 'https://example.com/rice')

    expect((await scraper.toRecipeObject()).totalTime).toBe(30)
    expect((await scraper.parse()).totalTime).toBe(30)
  })
})
