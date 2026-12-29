import { describe, expect, it } from 'bun:test'

import type { Ingredients } from '@/types/recipe.interface'

import { IngredientParserPlugin } from '../ingredient-parser.processor'

describe('IngredientParserPlugin', () => {
  const plugin = new IngredientParserPlugin()

  describe('shouldProcess', () => {
    it('should return true for ingredients field', () => {
      expect(plugin.shouldProcess('ingredients')).toBe(true)
    })

    it('should return false for other fields', () => {
      expect(plugin.shouldProcess('title')).toBe(false)
      expect(plugin.shouldProcess('description')).toBe(false)
      expect(plugin.shouldProcess('instructions')).toBe(false)
    })
  })

  describe('process', () => {
    it('should parse a simple ingredient', async () => {
      const ingredients: Ingredients = [
        {
          name: null,
          items: [{ value: '2 cups flour' }],
        },
      ]

      const result = await plugin.process('ingredients', ingredients)

      expect(result).toEqual([
        {
          name: null,
          items: [
            {
              value: '2 cups flour',
              parsed: {
                quantity: 2,
                quantity2: null,
                unitOfMeasure: 'cups',
                unitOfMeasureID: 'cup',
                description: 'flour',
                isGroupHeader: false,
              },
            },
          ],
        },
      ])
    })

    it('should parse ingredients with ranges', async () => {
      const ingredients: Ingredients = [
        {
          name: null,
          items: [{ value: '1-2 tablespoons olive oil' }],
        },
      ]

      const result = await plugin.process('ingredients', ingredients)

      expect(result[0].items[0].parsed).toMatchObject({
        quantity: 1,
        quantity2: 2,
        unitOfMeasureID: 'tablespoon',
        description: 'olive oil',
      })
    })

    it('should parse ingredients without units', async () => {
      const ingredients: Ingredients = [
        {
          name: null,
          items: [{ value: '3 eggs' }],
        },
      ]

      const result = await plugin.process('ingredients', ingredients)

      expect(result[0].items[0].parsed).toEqual({
        quantity: 3,
        quantity2: null,
        unitOfMeasure: null,
        unitOfMeasureID: null,
        description: 'eggs',
        isGroupHeader: false,
      })
    })

    it('should handle fractions', async () => {
      const ingredients: Ingredients = [
        {
          name: null,
          items: [{ value: '1/2 cup sugar' }],
        },
      ]

      const result = await plugin.process('ingredients', ingredients)

      expect(result[0].items[0].parsed).toMatchObject({
        quantity: 0.5,
        quantity2: null,
        unitOfMeasureID: 'cup',
        description: 'sugar',
      })
    })

    it('should handle mixed numbers', async () => {
      const ingredients: Ingredients = [
        {
          name: null,
          items: [{ value: '1 1/2 cups milk' }],
        },
      ]

      const result = await plugin.process('ingredients', ingredients)

      expect(result[0].items[0].parsed).toMatchObject({
        quantity: 1.5,
        unitOfMeasureID: 'cup',
        description: 'milk',
      })
    })

    it('should preserve group names', async () => {
      const ingredients: Ingredients = [
        {
          name: 'For the sauce',
          items: [{ value: '2 tablespoons butter' }, { value: '1 cup cream' }],
        },
        {
          name: 'For the pasta',
          items: [{ value: '200g spaghetti' }],
        },
      ]

      const result = await plugin.process('ingredients', ingredients)

      expect(result[0].name).toBe('For the sauce')
      expect(result[1].name).toBe('For the pasta')
      expect(result[0].items).toHaveLength(2)
      expect(result[1].items).toHaveLength(1)
    })

    it('should handle group headers in ingredient text', async () => {
      const ingredients: Ingredients = [
        {
          name: null,
          items: [{ value: 'For the topping:' }],
        },
      ]

      const result = await plugin.process('ingredients', ingredients)

      expect(result[0].items[0].parsed?.isGroupHeader).toBe(true)
    })

    it('should return non-ingredient values unchanged', async () => {
      const title = 'My Recipe'
      const result = await plugin.process('title', title)
      expect(result).toBe(title)
    })

    it('should return non-array ingredients unchanged', async () => {
      const invalidValue = 'not an array'
      const result = await plugin.process('ingredients', invalidValue)
      expect(result).toBe(invalidValue)
    })
  })

  describe('with normalizeUOM option', () => {
    const pluginWithNormalize = new IngredientParserPlugin({
      normalizeUOM: true,
    })

    it('should normalize unit of measure', async () => {
      const ingredients: Ingredients = [
        {
          name: null,
          items: [{ value: '2 tbsp butter' }],
        },
      ]

      const result = await pluginWithNormalize.process('ingredients', ingredients)

      expect(result[0].items[0].parsed).toMatchObject({
        quantity: 2,
        unitOfMeasure: 'tablespoon',
        unitOfMeasureID: 'tablespoon',
        description: 'butter',
      })
    })
  })

  describe('language', () => {
    const parse = async (value: string, language?: string | null, options = {}) => {
      const [group] = await new IngredientParserPlugin(options).process(
        'ingredients',
        [{ name: null, items: [{ value }] }] as Ingredients,
        language,
      )

      return group.items[0]
    }

    it('reads units and numbers in the language it is given', async () => {
      expect((await parse('1,5 EL Zucker', 'de')).parsed).toMatchObject({
        quantity: 1.5,
        unitOfMeasureID: 'tablespoon',
        description: 'Zucker',
      })
      expect((await parse('2 EL Zucker')).parsed).toMatchObject({ unitOfMeasureID: null })
    })

    it("keeps the page's line, whatever the parser was given", async () => {
      const item = await parse('五花肉500克（切成 2 cm 块）', 'zh', {
        includeMeta: true,
        descriptionMeasurements: true,
      })

      expect(item.value).toBe('五花肉500克（切成 2 cm 块）')
      expect(item.parsed).toMatchObject({
        quantity: 500,
        meta: { sourceText: item.value },
        descriptionMeasurements: [{ text: '2 cm', sourceStartIndex: null, sourceEndIndex: null }],
      })
    })

    it.each([
      ['1 (12- to 14-pound) turkey', '(12- to 14-pound) turkey', '12- to 14-pound', 12, 14],
      ['1 (10-1/2 ounce) can soup', '(10-1/2 ounce) soup', '10-1/2 ounce', 10.5, null],
      ['2-1/2 lb beef, in 1-1/2-inch cubes', 'beef, in 1-1/2-inch cubes', '1-1/2-inch', 1.5, null],
    ])(
      'measures "%s" in the words of the page',
      async (line, description, text, quantity, quantity2) => {
        const { parsed } = await parse(line, 'en', {
          includeMeta: true,
          descriptionMeasurements: true,
        })
        const [measurement] = parsed?.descriptionMeasurements ?? []

        expect(parsed).toMatchObject({ description, meta: { sourceText: line } })
        expect(measurement).toMatchObject({ text, quantity, quantity2 })
        expect(
          line.slice(measurement?.sourceStartIndex ?? 0, measurement?.sourceEndIndex ?? 0),
        ).toBe(text)
        expect(description.slice(measurement?.startIndex, measurement?.endIndex)).toBe(text)
      },
    )

    it('keeps the positions in a line it does not rewrite', async () => {
      const { parsed } = await parse('1 lb beef, cut into 2 inch cubes', 'en', {
        descriptionMeasurements: true,
      })

      expect(parsed?.descriptionMeasurements?.[0]?.sourceStartIndex).toBe(20)
    })
  })
})
