import { describe, expect, it } from 'bun:test'

import { load } from 'cheerio'

import { ExtractionFailedException, UnsupportedFieldException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { isIngredients } from '@/utils/ingredients'
import { isInstructions } from '@/utils/instructions'

import { SchemaOrgException, SchemaOrgJsonLdParseException, SchemaOrgPlugin } from '../index'

const minimalJsonLd = `
<script type="application/ld+json">
{
  "@graph": [
    { "@type": "WebSite", "name": "MySite" },
    {
      "@type": "Recipe",
      "name": "RecipeName",
      "author": "RecipeAuthor",
      "description": "Desc",
      "image": "https://img.jpg",
      "recipeIngredient": [" a ", "b"],
      "recipeInstructions": ["step1", "step2"],
      "recipeCategory": "Cat",
      "recipeYield": "4",
      "totalTime": "PT10M",
      "cookTime": "PT5M",
      "prepTime": "PT5M",
      "recipeCuisine": ["Cuisine"],
      "cookingMethod": "Bake",
      "aggregateRating": {
        "@type": "AggregateRating",
        "@id": "r1",
        "ratingValue": 4.5,
        "ratingCount": 10
      },
      "nutrition": { "calories": "100" },
      "keywords": ["kw1", " kw2 "],
      "suitableForDiet": "http://schema.org/Vegetarian"
    }
  ]
}
</script>`

describe('SchemaOrgException', () => {
  it('should throw an error with the correct message', () => {
    const error = new SchemaOrgException('title', null)
    expect(error).toBeInstanceOf(ExtractionFailedException)
    expect(error.name).toBe('SchemaOrgException')
    expect(error.message).toBe('Invalid value for "title": null')
  })
})

describe('SchemaOrgPlugin', () => {
  const $ = load(minimalJsonLd)
  const plugin = new SchemaOrgPlugin($)

  it('supports known recipe fields', () => {
    const keys = Object.keys(plugin['extractors'])
    expect(plugin.supports('title')).toBe(keys.includes('title'))
    expect(plugin.supports('ingredients')).toBe(true)
    expect(plugin.supports('dietaryRestrictions')).toBe(true)
    expect(plugin.supports('unknown' as keyof RecipeFields)).toBe(false)
  })

  it('extracts simple string fields', () => {
    expect(plugin.extract('siteName')).toBe('MySite')
    expect(plugin.extract('title')).toBe('RecipeName')
    expect(plugin.extract('author')).toBe('RecipeAuthor')
    expect(plugin.extract('description')).toBe('Desc')
    expect(plugin.extract('cookingMethod')).toBe('Bake')
  })

  it('resolves author references by @id', () => {
    const jsonWithAuthorReference = `
      <script type="application/ld+json">
      {
        "@graph": [
          {
            "@type": "Person",
            "@id": "https://example.com/#author",
            "name": "Reference Author"
          },
          {
            "@type": "Recipe",
            "name": "Recipe With Referenced Author",
            "author": { "@id": "https://example.com/#author" }
          }
        ]
      }
      </script>`

    const refPlugin = new SchemaOrgPlugin(load(jsonWithAuthorReference))

    expect(refPlugin.extract('author')).toBe('Reference Author')
  })

  it('extracts image and validates URL', () => {
    expect(plugin.extract('image')).toBe('https://img.jpg')
  })

  it('extracts numeric durations and times', () => {
    expect(plugin.extract('totalTime')).toBe(10)
    expect(plugin.extract('cookTime')).toBe(5)
    expect(plugin.extract('prepTime')).toBe(5)
    expect(plugin.extract('yields')).toBe('4 servings')
  })

  it('treats unparseable durations as missing', () => {
    const templatedPlugin = new SchemaOrgPlugin(
      load(minimalJsonLd.replace('"cookTime": "PT5M"', '"cookTime": "PTnullM"')),
    )

    expect(templatedPlugin.extract('cookTime')).toBeNull()
    expect(templatedPlugin.extract('prepTime')).toBe(5)
    expect(templatedPlugin.extract('totalTime')).toBe(10)
  })

  it('does not add up a total that leaves out an unreadable part', () => {
    const times = (total: string, prep: string, cook: string) => {
      const timesPlugin = new SchemaOrgPlugin(
        load(
          minimalJsonLd
            .replace('"totalTime": "PT10M"', `"totalTime": "${total}"`)
            .replace('"prepTime": "PT5M"', `"prepTime": "${prep}"`)
            .replace('"cookTime": "PT5M"', `"cookTime": "${cook}"`),
        ),
      )
      const totalTime = () => timesPlugin.extract('totalTime')

      return { totalTime, prepTime: timesPlugin.extract('prepTime') }
    }

    const unreadable = times('30 นาที', '10 นาที', 'PT20M')
    expect(unreadable.totalTime).toThrow(SchemaOrgException)
    expect(unreadable.prepTime).toBeNull()

    expect(times('30\u5206\u949f', 'PT10M', 'PT20M').totalTime()).toBe(30)
    expect(times('1 hour (plus chilling)', 'PT10M', 'PT20M').totalTime()).toBe(60)
    expect(times('PT0M', 'PT10M', 'PT20M').totalTime()).toBe(30)

    for (const unread of [
      'an hour',
      'half an hour',
      'eine Stunde',
      'en timme',
      'en time',
      'halv time',
      '一小时',
    ]) {
      expect(times('', unread, 'PT30M').totalTime).toThrow(SchemaOrgException)
      expect(times('', 'PT30M', unread).totalTime).toThrow(SchemaOrgException)
      expect(times('PT90M', unread, 'PT30M').totalTime()).toBe(90)
    }

    // These parts state no time, so the other one is the total.
    for (const placeholder of [
      'PTnullM',
      '0',
      'N/A',
      'none',
      '--',
      '\u2014',
      'PT0M',
      '0 minutes',
      '0 hours and 0 minutes',
      'minutes',
      'N/A minutes',
      'null hours null minutes',
      'heures et minutes',
      'N/A uur en N/A minuten',
      'hour(s) minute(s)',
      'Stunde(n)',
      'Prep Time (approx.)',
      'Overnight',
    ]) {
      expect(times('', placeholder, 'PT20M').totalTime()).toBe(20)
      expect(times('', 'PT20M', placeholder).totalTime()).toBe(20)
    }

    const started = performance.now()
    times('', `${' '.repeat(80_000)}x`, 'PT20M').totalTime()
    expect(performance.now() - started).toBeLessThan(500)
  })

  it('reads the most specific yield when several are published', () => {
    const yieldOf = (value: string) =>
      new SchemaOrgPlugin(
        load(minimalJsonLd.replace('"recipeYield": "4"', `"recipeYield": ${value}`)),
      ).extract('yields')

    expect(yieldOf('["4", "4-6"]')).toBe('4-6 servings')
    expect(yieldOf('[28, "28-32 cookies"]')).toBe('28-32 cookies')
    expect(yieldOf('["20", "2 pies"]')).toBe('20 servings')
  })

  it('reads a yield whose amount and unit are apart', () => {
    const yieldOf = (value: string) =>
      new SchemaOrgPlugin(
        load(minimalJsonLd.replace('"recipeYield": "4"', `"recipeYield": ${value}`)),
      ).extract('yields')

    expect(yieldOf('{ "@type": "QuantitativeValue", "value": "6", "unitText": "cookies" }')).toBe(
      '6 cookies',
    )
    expect(yieldOf('{ "@type": "QuantitativeValue", "value": 6 }')).toBe('6 servings')
  })

  it('reads thousands split by a no-break space, but not by an ordinary one', () => {
    const extract = (key: 'yields' | 'prepTime', from: string, to: string) =>
      new SchemaOrgPlugin(load(minimalJsonLd.replace(from, to))).extract(key)
    const yieldOf = (value: string) =>
      extract('yields', '"recipeYield": "4"', `"recipeYield": ${value}`)

    expect(yieldOf('"1\u00a0200 portions"')).toBe('1200 servings')
    expect(yieldOf('"1\u202f200\u00a0portions"')).toBe('1200 servings')
    expect(yieldOf('["1\u00a0200", "1\u00a0200 portions"]')).toBe('1200 servings')
    expect(yieldOf('{ "name": "1\u00a0200 portions" }')).toBe('1200 servings')
    expect(yieldOf('"4 250 g steaks"')).toBe('4 250 g steaks')
    expect(yieldOf('"4\u00a0250\u00a0g steaks"')).toBe('4 250 g steaks')
    expect(extract('prepTime', '"prepTime": "PT5M"', '"prepTime": "1\u00a0440 minutes"')).toBe(1440)
  })

  it('decodes entities in yields and times', () => {
    const extract = (key: 'yields' | 'prepTime', from: string, to: string) =>
      new SchemaOrgPlugin(load(minimalJsonLd.replace(from, to))).extract(key)
    const yieldOf = (value: string) =>
      extract('yields', '"recipeYield": "4"', `"recipeYield": ${value}`)

    expect(yieldOf('"4&nbsp;portions"')).toBe('4 servings')
    expect(yieldOf('"1&nbsp;200 portions"')).toBe('1200 servings')
    expect(yieldOf('"1&#8239;200 portions"')).toBe('1200 servings')
    expect(yieldOf('"9 fish &amp; chips"')).toBe('9 fish & chips')
    expect(yieldOf('"9 rice balls <6 cm"')).toBe('9 rice balls <6 cm')
    expect(extract('prepTime', '"prepTime": "PT5M"', '"prepTime": "30&nbsp;minutes"')).toBe(30)
  })

  it('extracts ingredient and instruction lists', () => {
    const ingredients = plugin.extract('ingredients')

    expect(isIngredients(ingredients)).toBe(true)
    expect(ingredients).toEqual([{ name: null, items: [{ value: 'a' }, { value: 'b' }] }])

    const instructions = plugin.extract('instructions')
    expect(isInstructions(instructions)).toBe(true)
    expect(instructions).toEqual([{ name: null, items: [{ value: 'step1' }, { value: 'step2' }] }])
  })

  it('drops WP Recipe Maker step names, which the page never shows', () => {
    const jsonWithStepNames = `
      <script type="application/ld+json">
      {
        "@type": "Recipe",
        "name": "Tacos",
        "recipeInstructions": [
          {
            "@type": "HowToStep",
            "name": "Mix",
            "text": "Add the seasonings to a bowl.",
            "url": "https://example.com/tacos/#wprm-recipe-146816-step-0-0"
          },
          {
            "@type": "HowToStep",
            "name": "Combine",
            "text": "Stir in the broth.",
            "url": "https://example.com/tacos/#step-2"
          }
        ]
      }
      </script>`

    const stepNamePlugin = new SchemaOrgPlugin(load(jsonWithStepNames))

    expect(stepNamePlugin.extract('instructions')).toEqual([
      {
        name: null,
        items: [
          { value: 'Add the seasonings to a bowl.' },
          { value: 'Combine' },
          { value: 'Stir in the broth.' },
        ],
      },
    ])
  })

  it('keeps repeated ingredient values, such as salt in two groups', () => {
    const jsonWithRepeats = `
      <script type="application/ld+json">
      {
        "@type": "Recipe",
        "name": "Test",
        "recipeIngredient": ["salt", "pepper", "salt", "garlic", "pepper"]
      }
      </script>`
    const repeatPlugin = new SchemaOrgPlugin(load(jsonWithRepeats))
    const ingredients = repeatPlugin.extract('ingredients')

    expect(ingredients).toEqual([
      {
        name: null,
        items: [
          { value: 'salt' },
          { value: 'pepper' },
          { value: 'salt' },
          { value: 'garlic' },
          { value: 'pepper' },
        ],
      },
    ])
  })

  it('extracts categorical and list fields', () => {
    expect(Array.from(plugin.extract('category'))).toEqual(['Cat'])
    expect(Array.from(plugin.extract('cuisine'))).toEqual(['Cuisine'])
    expect(Array.from(plugin.extract('keywords'))).toEqual(['kw1', 'kw2'])
  })

  it('splits lists at full-width commas', () => {
    const chinesePlugin = new SchemaOrgPlugin(
      load(
        '<script type="application/ld+json">{"@type": "Recipe", "keywords": "烤箱\uff0c焗饭、烘焙", "recipeCategory": "早餐、蛋糕"}</script>',
      ),
    )

    expect([...chinesePlugin.extract('keywords')]).toEqual(['烤箱', '焗饭', '烘焙'])
    expect([...chinesePlugin.extract('category')]).toEqual(['早餐', '蛋糕'])
  })

  it('splits comma-joined entries in a keywords array', () => {
    const joinedPlugin = new SchemaOrgPlugin(
      load(`<script type="application/ld+json">
        {"@type": "Recipe", "name": "Test", "keywords": ["icing, frosting, dessert", "cake"]}
      </script>`),
    )

    expect(Array.from(joinedPlugin.extract('keywords'))).toEqual([
      'icing',
      'frosting',
      'dessert',
      'cake',
    ])
  })

  it('extracts the rating and its count', () => {
    expect(plugin.extract('rating')).toEqual({ value: 4.5, count: 10 })
  })

  it.each([
    ['no count', '"ratingValue": "4.6"', { value: 4.6, count: null }],
    [
      'a review count when there is no rating count',
      '"ratingValue": "4", "reviewCount": "7"',
      { value: 4, count: 7 },
    ],
  ])('extracts a rating with %s', (_case, fields, rating) => {
    const ratedPlugin = new SchemaOrgPlugin(
      load(
        `<script type="application/ld+json">{"@type": "Recipe", "name": "Rice", "aggregateRating": {"@type": "AggregateRating", ${fields}}}</script>`,
      ),
    )

    expect(ratedPlugin.extract('rating')).toEqual(rating)
  })

  it.each([
    ['a count of 0, a placeholder', '"ratingValue": "4", "ratingCount": "0"'],
    ['an average of 0', '"ratingValue": "0", "ratingCount": "0"'],
  ])('reports no rating for %s', (_case, fields) => {
    const placeholderPlugin = new SchemaOrgPlugin(
      load(
        `<script type="application/ld+json">{"@type": "Recipe", "name": "Rice", "aggregateRating": {"@type": "AggregateRating", ${fields}}}</script>`,
      ),
    )

    expect(() => placeholderPlugin.extract('rating')).toThrow()
  })

  it('reads step text from the directions inside a HowToStep', () => {
    const directionsPlugin = new SchemaOrgPlugin(
      load(
        `<script type="application/ld+json">{"@type": "Recipe", "name": "Rice", "recipeInstructions": [
          {"@type": "HowToStep", "itemListElement": {"@type": "HowToDirection", "text": "Rinse the rice."}},
          {"@type": "HowToStep", "itemListElement": [
            {"@type": "HowToDirection", "text": "Add water."},
            {"@type": "HowToDirection", "text": "Boil."}
          ]},
          {"@type": "HowToStep", "text": "Serve.", "itemListElement": {"@type": "HowToDirection", "text": "Serve."}}
        ]}</script>`,
      ),
    )

    expect(directionsPlugin.extract('instructions')).toEqual([
      {
        name: null,
        items: [{ value: 'Rinse the rice.' }, { value: 'Add water. Boil.' }, { value: 'Serve.' }],
      },
    ])
  })

  it('extracts a rating published without a type', () => {
    const untypedPlugin = new SchemaOrgPlugin(
      load(
        '<script type="application/ld+json">{"@type": "Recipe", "name": "Rice", "aggregateRating": {"ratingValue": 4.653, "ratingCount": 52}}</script>',
      ),
    )

    expect(untypedPlugin.extract('rating')).toEqual({ value: 4.65, count: 52 })
  })

  it('leaves the name of the nutrition entity out of the nutrients', () => {
    const namedPlugin = new SchemaOrgPlugin(
      load(
        '<script type="application/ld+json">{"@type": "Recipe", "name": "Rice", "nutrition": {"@type": "NutritionInformation", "name": "Rice", "calories": "200"}}</script>',
      ),
    )

    expect(namedPlugin.extract('nutrients')).toEqual(new Map([['calories', '200']]))
  })

  it('normalizes percentage-style ratings to a 5-point scale', () => {
    const percentageRatingJson = `
      <script type="application/ld+json">
      {
        "@type": "Recipe",
        "name": "Percentage Rated Recipe",
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": "97.9",
          "ratingCount": "2053",
          "bestRating": "100",
          "worstRating": "0"
        }
      }
      </script>`

    const percentageRatingPlugin = new SchemaOrgPlugin(load(percentageRatingJson))

    expect(percentageRatingPlugin.extract('rating')).toEqual({ value: 4.9, count: 2053 })
  })

  it('extracts nutrients and dietary restrictions', () => {
    const nutrients = plugin.extract('nutrients')
    expect(nutrients.get('calories')).toBe('100')
    const diets = Array.from(plugin.extract('dietaryRestrictions'))
    expect(diets).toEqual(['Vegetarian'])
  })

  it('groups WPRM ingredients', () => {
    const wprmHtml = `
      <script type="application/ld+json">
      {
        "@type": "Recipe",
        "name": "Grouped Recipe",
        "recipeIngredient": [
          "1 cup flour",
          "2 eggs",
          "1 cup milk"
        ]
      }
      </script>
      <div class="wprm-recipe-ingredients-container">
        <div class="wprm-recipe-ingredient-group">
          <h4 class="wprm-recipe-group-name">Batter</h4>
          <ul class="wprm-recipe-ingredients">
            <li class="wprm-recipe-ingredient">1 cup flour</li>
            <li class="wprm-recipe-ingredient">2 eggs</li>
          </ul>
        </div>
        <div class="wprm-recipe-ingredient-group">
          <h4 class="wprm-recipe-group-name">Sauce</h4>
          <ul class="wprm-recipe-ingredients">
            <li class="wprm-recipe-ingredient">1 cup milk</li>
          </ul>
        </div>
      </div>`

    const wprmPlugin = new SchemaOrgPlugin(load(wprmHtml))

    expect(wprmPlugin.extract('ingredients')).toEqual([
      {
        name: 'Batter',
        items: [{ value: '1 cup flour' }, { value: '2 eggs' }],
      },
      {
        name: 'Sauce',
        items: [{ value: '1 cup milk' }],
      },
    ])
  })

  it('throws UnsupportedFieldException for unsupported field', () => {
    expect(() => plugin.extract('foo' as keyof RecipeFields)).toThrow(UnsupportedFieldException)
  })

  it('throws SchemaOrgException for missing required field', () => {
    // JSON-LD missing 'name' for Recipe
    const badJson = `<script type="application/ld+json">{"@type":"Recipe"}</script>`
    const badPlugin = new SchemaOrgPlugin(load(badJson))
    expect(() => badPlugin.extract('title')).toThrow('No value found for "title"')
  })

  it('reads an image address without a scheme', () => {
    const page = `<script type="application/ld+json">{"@type":"Recipe","image":"//images.example/soup.jpg"}</script>`

    expect(new SchemaOrgPlugin(load(page)).extract('image')).toBe('https://images.example/soup.jpg')
  })

  it('throws SchemaOrgException for invalid image', () => {
    const badImgJson = `<script type="application/ld+json">{"@type":"Recipe","image":"nope"}</script>`
    const badPlugin = new SchemaOrgPlugin(load(badImgJson))
    expect(() => badPlugin.extract('image')).toThrow('Invalid value for "image": nope')
  })

  it('recovers malformed JSON-LD when control chars are inside string values', () => {
    const recoverableMalformedJsonLd = `
      <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Recipe","name":"Broken","author":{"@type":"Person","name":"A","description":"line1
line2"}}
      </script>
      <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Article","headline":"Fallback Article"}
      </script>
    `

    const plugin = new SchemaOrgPlugin(load(recoverableMalformedJsonLd))
    expect(plugin.extract('author')).toBe('A')
  })

  it('throws SchemaOrgJsonLdParseException when malformed JSON-LD is irreparable and blocks recipe extraction', () => {
    const irreparableMalformedJsonLd = `
      <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Recipe","name":"Broken"
      </script>
      <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Article","headline":"Fallback Article"}
      </script>
    `

    const plugin = new SchemaOrgPlugin(load(irreparableMalformedJsonLd))

    expect(() => plugin.extract('author')).toThrow(SchemaOrgJsonLdParseException)
    expect(() => plugin.extract('author')).toThrow(
      'Failed to parse JSON-LD while extracting "author"',
    )
  })

  it('does not throw SchemaOrgJsonLdParseException if another valid Recipe exists', () => {
    const mixedJsonLd = `
      <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Recipe","name":"Broken","author":{"@type":"Person","name":"A","description":"line1
line2"}}
      </script>
      <script type="application/ld+json">
      {
        "@context":"https://schema.org",
        "@type":"Recipe",
        "name":"Working Recipe",
        "author":{"@type":"Person","name":"Good Author"}
      }
      </script>
    `

    const plugin = new SchemaOrgPlugin(load(mixedJsonLd))
    expect(plugin.extract('author')).toBe('Good Author')
  })

  describe('inspectRecipeEvidence', () => {
    it('detects ingredients and instructions even when author is missing', () => {
      const missingAuthorPlugin = new SchemaOrgPlugin(
        load(`
          <script type="application/ld+json">
            {
              "@type":"Recipe",
              "name":"Simple Rice",
              "recipeIngredient":["1 cup rice"],
              "recipeInstructions":["Cook the rice."]
            }
          </script>
        `),
      )

      expect(missingAuthorPlugin.inspectRecipeEvidence()).toEqual({
        status: 'detected',
        structuredRecipeFound: true,
        ingredientsFound: true,
        instructionsFound: true,
      })
    })

    it('reports no evidence for a non-recipe document', () => {
      const articlePlugin = new SchemaOrgPlugin(
        load('<article><h1>Ordinary article</h1></article>'),
      )

      expect(articlePlugin.inspectRecipeEvidence()).toEqual({
        status: 'not-detected',
        structuredRecipeFound: false,
        ingredientsFound: false,
        instructionsFound: false,
      })
    })

    it('reports partial structured recipe evidence as uncertain', () => {
      const partialPlugin = new SchemaOrgPlugin(
        load(`
          <script type="application/ld+json">
            {"@type":"Recipe","name":"Incomplete Recipe"}
          </script>
        `),
      )

      expect(partialPlugin.inspectRecipeEvidence()).toEqual({
        status: 'uncertain',
        structuredRecipeFound: true,
        ingredientsFound: false,
        instructionsFound: false,
        reasons: ['partial-evidence'],
      })
    })

    it('does not treat blank instructions as strong evidence', () => {
      const blankInstructionsPlugin = new SchemaOrgPlugin(
        load(`
          <script type="application/ld+json">
            {
              "@type":"Recipe",
              "recipeIngredient":["1 cup rice"],
              "recipeInstructions":""
            }
          </script>
        `),
      )

      expect(blankInstructionsPlugin.inspectRecipeEvidence()).toEqual({
        status: 'uncertain',
        structuredRecipeFound: true,
        ingredientsFound: true,
        instructionsFound: false,
        reasons: ['partial-evidence'],
      })
    })

    it('reports malformed structured data as uncertain', () => {
      const malformedPlugin = new SchemaOrgPlugin(
        load(`
          <script type="application/ld+json">
            {"@type":"Recipe","name":"Broken"
          </script>
        `),
      )

      expect(malformedPlugin.inspectRecipeEvidence()).toEqual({
        status: 'uncertain',
        structuredRecipeFound: false,
        ingredientsFound: false,
        instructionsFound: false,
        reasons: ['malformed-structured-data'],
      })
    })

    it('lets complete evidence win when another JSON-LD block is malformed', () => {
      const mixedPlugin = new SchemaOrgPlugin(
        load(`
          <script type="application/ld+json">
            {"@type":"Recipe","name":"Broken"
          </script>
          <script type="application/ld+json">
            {
              "@type":"Recipe",
              "recipeIngredient":["1 cup rice"],
              "recipeInstructions":["Cook the rice."]
            }
          </script>
        `),
      )

      expect(mixedPlugin.inspectRecipeEvidence()).toEqual({
        status: 'detected',
        structuredRecipeFound: true,
        ingredientsFound: true,
        instructionsFound: true,
      })
    })

    it('inspects the existing merged effective recipe', () => {
      const mergedPlugin = new SchemaOrgPlugin(
        load(`
          <script type="application/ld+json">
            {"@type":"Recipe","recipeIngredient":["1 cup rice"]}
          </script>
          <script type="application/ld+json">
            {"@type":"Recipe","recipeInstructions":["Cook the rice."]}
          </script>
        `),
      )

      expect(mergedPlugin.inspectRecipeEvidence()).toEqual({
        status: 'detected',
        structuredRecipeFound: true,
        ingredientsFound: true,
        instructionsFound: true,
      })
    })
  })
})

describe('SchemaOrgPlugin Recipe detection', () => {
  function plugin(node: object) {
    return new SchemaOrgPlugin(
      load(`<script type="application/ld+json">${JSON.stringify(node)}</script>`),
    )
  }

  const context = { '@context': 'https://schema.org' }

  it('reads a Recipe whose type is not the first of its types', () => {
    const scraped = plugin({ ...context, '@type': ['Article', 'Recipe'], name: 'Soup' })

    expect(scraped.extract('title')).toBe('Soup')
  })

  it('reads a Recipe that carries its own @graph', () => {
    const scraped = plugin({
      ...context,
      '@type': 'Recipe',
      name: 'Soup',
      '@graph': [{ '@type': 'Organization', name: 'Publisher' }],
    })

    expect(scraped.extract('title')).toBe('Soup')
  })

  it('reads a @graph whose positions are object keys', () => {
    const scraped = plugin({
      ...context,
      '@graph': {
        '0': { '@type': 'WebSite', name: 'Soups' },
        '1': false,
        '3': { '@type': 'Recipe', name: 'Soup' },
      },
    })

    expect(scraped.extract('title')).toBe('Soup')
    expect(scraped.extract('siteName')).toBe('Soups')
  })

  it('reads a @graph that is one Recipe', () => {
    const scraped = plugin({ ...context, '@graph': { '@type': 'Recipe', name: 'Soup' } })

    expect(scraped.extract('title')).toBe('Soup')
  })

  it('keeps its own fields when its @graph holds another Recipe', () => {
    const scraped = plugin({
      ...context,
      '@type': 'Recipe',
      name: 'Soup',
      '@graph': [{ '@type': 'Recipe', name: 'Related' }],
    })

    expect(scraped.extract('title')).toBe('Soup')
  })

  it('keeps the fields of a Recipe when one after it leaves them empty', () => {
    const scraped = plugin({
      ...context,
      '@graph': [
        {
          '@type': 'Recipe',
          name: 'Soup',
          description: 'Warm.',
          recipeCuisine: ['Greek'],
          recipeCategory: 'Starter',
        },
        {
          '@type': 'Recipe',
          name: 'Leek soup',
          description: '',
          recipeCuisine: [],
          recipeCategory: null,
        },
      ],
    })

    expect(scraped.extract('title')).toBe('Leek soup')
    expect(scraped.extract('description')).toBe('Warm.')
    expect(scraped.extract('cuisine')).toEqual(new Set(['Greek']))
    expect(scraped.extract('category')).toEqual(new Set(['Starter']))
  })

  it('reads the steps of a section that is also typed as a step', () => {
    const scraped = plugin({
      ...context,
      '@type': 'Recipe',
      recipeInstructions: [
        {
          '@type': ['HowToSection', 'HowToStep'],
          name: 'Sauce',
          itemListElement: [{ '@type': 'HowToStep', text: 'Boil it.' }],
        },
      ],
    })

    expect(scraped.extract('instructions')).toEqual([
      { name: 'Sauce', items: [{ value: 'Boil it.' }] },
    ])
  })

  it('reads the text of a step that is also typed as a section', () => {
    const scraped = plugin({
      ...context,
      '@type': 'Recipe',
      recipeInstructions: [{ '@type': ['HowToStep', 'HowToSection'], text: 'Boil it.' }],
    })

    expect(scraped.extract('instructions')).toEqual([
      { name: null, items: [{ value: 'Boil it.' }] },
    ])
  })
})
