import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { readPageIngredients } from '@/utils/ingredients'

/**
 * Recepty pre Vás publishes ingredients as "Mlieko: 1 dl" with no groups. The
 * page shows them as "1 dl Mlieko", under headings such as "NA CESTO".
 */
export class ReceptyPreVas extends AbstractScraper {
  static host() {
    return 'receptyprevas.sk'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
  } satisfies ScraperExtractors

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    return readPageIngredients(this.$, prevValue, {
      heading: '.ingredient-heading',
      item: 'tr:has(.ingredient-name)',
      exclude: '.ingredient-info-icon',
    })
  }
}
