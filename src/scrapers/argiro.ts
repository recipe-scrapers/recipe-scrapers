import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

/** The nutrient of each item in the list, which has classes for them. */
const NUTRIENTS = {
  '.item-calories': 'calories',
  '.item-fat': 'fatContent',
  '.item-hydra': 'carbohydrateContent',
  '.item-proteins': 'proteinContent',
} as const

/** Argiro's Recipe JSON-LD has all steps as one, and only the calories. */
export class Argiro extends AbstractScraper {
  static host() {
    return 'argiro.gr'
  }

  protected override readonly extractors = {
    nutrients: this.nutrients.bind(this),
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.wrap-ingredients .item-title',
    item: '.wrap-ingredients .text-wrap',
  }

  protected override readonly instructionStructure = {
    heading: '#recipe-content h4',
    item: '#recipe-content .recipe-entry-content > p',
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
}
