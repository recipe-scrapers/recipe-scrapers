import { describe, expect, it } from 'bun:test'

import { load } from 'cheerio/slim'

import {
  ExtractorPlugin,
  inspectRecipeEvidence,
  PostProcessorPlugin,
  type RecipeFields,
  scrapeRecipe,
} from '@/index'

const URL = 'https://example.com/rice'

/** A Recipe Page with the given language and Recipe fields. */
function page(htmlLang: string | null, fields: object = {}): string {
  const recipe = {
    '@type': 'Recipe',
    name: 'Rice',
    image: 'https://example.com/rice.jpg',
    recipeIngredient: ['1 cup rice'],
    recipeInstructions: ['Simmer the rice.'],
    ...fields,
  }

  return `<html${htmlLang === null ? '' : ` lang="${htmlLang}"`}><head>
    <script type="application/ld+json">${JSON.stringify(recipe)}</script>
  </head></html>`
}

// Written against the signatures plugins had before they were given a language.
class OldExtractor extends ExtractorPlugin {
  name = 'OldExtractor'
  priority = 100

  supports(field: keyof RecipeFields): boolean {
    return field === 'title'
  }

  extract<Key extends keyof RecipeFields>(_field: Key): RecipeFields[Key] {
    return 'Old extractor' as RecipeFields[Key]
  }
}

class OldPostProcessor extends PostProcessorPlugin {
  name = 'OldPostProcessor'
  priority = 1

  shouldProcess(field: keyof RecipeFields): boolean {
    return field === 'title'
  }

  process<T>(field: keyof RecipeFields, value: T): T {
    return (field === 'title' ? `${String(value)}, processed` : value) as T
  }
}

class LanguageExtractor extends OldExtractor {
  readonly languages: unknown[] = []

  override extract<Key extends keyof RecipeFields>(
    field: Key,
    language?: string | null,
  ): RecipeFields[Key] {
    this.languages.push(language)
    return super.extract(field)
  }
}

class LanguagePostProcessor extends OldPostProcessor {
  readonly languages = new Set<unknown>()

  override process<T>(field: keyof RecipeFields, value: T, language?: string | null): T {
    this.languages.add(language)
    return super.process(field, value)
  }
}

describe('reading ambiguous numbers', () => {
  it.each([
    ['the Declared Language', 'de', undefined, '1234 servings'],
    ['fallbackLanguage when the page declares none', null, 'de', '1234 servings'],
    ['the Declared Language over fallbackLanguage', 'en', 'de', '1.234 servings'],
    ['English with neither', null, undefined, '1.234 servings'],
  ])('uses %s', async (_case, htmlLang, fallbackLanguage, yields) => {
    const html = page(htmlLang, { recipeYield: '1.234 Portionen' })

    expect((await scrapeRecipe(html, URL, { fallbackLanguage })).yields).toBe(yields)
  })

  it('reads times in the Declared Language', async () => {
    const times = { prepTime: '1.440 Minuten', cookTime: '30 Minuten' }
    const recipe = await scrapeRecipe(page('de', times), URL)

    expect(recipe).toMatchObject({ prepTime: 1440, cookTime: 30, totalTime: 1470 })
  })

  it('reads averages and counts the same way in every language', async () => {
    const aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: '4.667',
      ratingCount: '1.234',
    }

    for (const language of ['de', 'en', null]) {
      const { rating } = await scrapeRecipe(page(language, { aggregateRating }), URL)
      expect(rating).toEqual({ value: 4.67, count: 1234 })
    }
  })

  it('does not read a JSON number as text in the Declared Language', async () => {
    expect((await scrapeRecipe(page('de', { recipeYield: 2.667 }), URL)).yields).toBe(
      '2.667 servings',
    )
  })

  it('reports only the language as filled by fallbackLanguage', async () => {
    const options = { fallbackLanguage: 'de', safeParse: true } as const
    const result = await scrapeRecipe(page(null, { recipeYield: '1.234 Portionen' }), URL, options)

    expect(result).toMatchObject({ success: true, filledByFallback: ['language'] })
  })
})

describe('the language plugins are given', () => {
  it('is optional, so plugins that do not take it keep working', async () => {
    const recipe = await scrapeRecipe(page('de'), URL, {
      extraExtractors: [new OldExtractor(load(''))],
      extraPostProcessors: [new OldPostProcessor()],
    })

    expect(recipe.title).toBe('Old extractor, processed')
  })

  it.each([
    ['de', undefined, 'de'],
    [null, 'nl', 'nl'],
    ['de', 'nl', 'de'],
    [null, undefined, null],
  ])('is the declared one (%s), else the fallback (%s)', async (htmlLang, fallback, language) => {
    const extractor = new LanguageExtractor(load(''))
    const processor = new LanguagePostProcessor()

    await scrapeRecipe(page(htmlLang), URL, {
      extraExtractors: [extractor],
      extraPostProcessors: [processor],
      fallbackLanguage: fallback,
    })

    expect(extractor.languages).toEqual([language])
    expect([...processor.languages]).toEqual([language])
  })

  it('does not change recipe evidence, even when fallbackLanguage is blank', async () => {
    const extraExtractors = [new LanguageExtractor(load(''))]
    const evidence = await inspectRecipeEvidence(page(null), URL, {
      extraExtractors,
      fallbackLanguage: ' ',
    })

    expect(evidence.status).toBe('detected')
  })
})

describe('parsed ingredients', () => {
  const parsed = async (htmlLang: string | null, line: string, fallbackLanguage?: string) => {
    const recipe = await scrapeRecipe(page(htmlLang, { recipeIngredient: [line] }), URL, {
      parseIngredients: true,
      fallbackLanguage,
    })

    return recipe.ingredients[0]?.items[0]
  }

  it.each([
    ['de', undefined, 'tablespoon'],
    [null, 'de', 'tablespoon'],
    ['en', 'de', null],
    [null, undefined, null],
  ])('read "EL" when the page declares %s and the fallback is %s', async (lang, fallback, unit) => {
    expect((await parsed(lang, '2 EL Zucker', fallback))?.parsed?.unitOfMeasureID).toBe(unit)
  })

  it("keep the page's wording in the ingredient itself", async () => {
    const item = await parsed(null, '五花肉500克')

    expect(item?.value).toBe('五花肉500克')
    expect(item?.parsed).toMatchObject({ quantity: 500, description: '五花肉' })
  })
})
