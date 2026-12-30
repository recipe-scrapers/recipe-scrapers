import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients, recoverIngredientGroups } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

/** The nutrient of each item in the list, which has classes for them. */
const NUTRIENTS = {
  '.item-calories': 'calories',
  '.item-fat': 'fatContent',
  '.item-hydra': 'carbohydrateContent',
  '.item-proteins': 'proteinContent',
} as const

/**
 * Argiro has two designs. The older one's Recipe JSON-LD has all steps as one,
 * and only the calories. The current one has no Recipe Structured Data.
 */
export class Argiro extends AbstractScraper {
  static host() {
    return 'argiro.gr'
  }

  protected override readonly extractors = {
    // The current design names no author. The older one credits Argiro for every recipe.
    author: (prevValue) => prevValue || 'Αργυρώ Μπαρμπαρίγου',
    category: (prevValue) => prevValue ?? this.tags('recipe-category'),
    cookTime: (prevValue) => prevValue ?? this.minutes('cooking_time'),
    cuisine: (prevValue) => prevValue ?? this.tags('cuisine'),
    description: (prevValue) =>
      prevValue || this.$('meta[name="description"]').attr('content') || null,
    dietaryRestrictions: (prevValue) => prevValue ?? this.tags('dietary-category'),
    equipment: () => new Set(texts(this.$, '.equipment__item .equipment__item__name')),
    ingredients: this.ingredients.bind(this),
    keywords: (prevValue) =>
      prevValue ??
      new Set(['basic-ingredient', 'meal-type', 'tag'].flatMap((kind) => [...this.tags(kind)])),
    nutrients: this.nutrients.bind(this),
    prepTime: (prevValue) => prevValue ?? this.minutes('preparation_time'),
    title: (prevValue) => prevValue || requiredText(this.$, 'h1.single_recipe__title', 'title'),
    totalTime: (prevValue) => {
      const total =
        (this.minutes('preparation_time') ?? 0) + (this.minutes('cooking_time') ?? 0) || null
      return prevValue ?? total
    },
    yields: (prevValue) =>
      prevValue || parseYields(requiredText(this.$, '.item.portions .item__title', 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    heading: '#recipe-content h4, .single_recipe__method_steps__title',
    item: '#recipe-content .recipe-entry-content > p, .single_recipe__method_steps li',
  }

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    if (prevValue) {
      return recoverIngredientGroups(this.$, prevValue, {
        heading: '.wrap-ingredients .item-title',
        item: '.wrap-ingredients .text-wrap',
      })
    }

    return readPageIngredients(this.$, prevValue, {
      scope: '.single_recipe__left_column .ingredients',
      heading: '.ingredients__title',
      item: '.ingredient-label',
    })
  }

  /** The amounts, with the unit that the page has in the label: "Fat (g)". */
  protected nutrients(): RecipeFields['nutrients'] {
    const nutrients = new Map<string, string>()

    for (const [item, nutrient] of Object.entries(NUTRIENTS)) {
      const $item = this.$('.meta-nutritions').first().find(item)
      const [amount] = texts(this.$, $item.find('.field'))
      const [unit = ''] = texts(this.$, $item.find('.title i'))

      if (amount) nutrients.set(nutrient, `${amount} ${unit.replace(/[()]/g, '')}`.trim())
    }

    return nutrients
  }

  private minutes(name: 'cooking_time' | 'preparation_time'): number | null {
    return optionalMinutes(this.$, `.item.${name} .item__title`)
  }

  /** The tags of one kind, which is part of their address. */
  private tags(kind: string): Set<string> {
    return new Set(texts(this.$, `.article__tags a[href*="/${kind}/"]`))
  }
}
