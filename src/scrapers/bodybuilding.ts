import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'

/**
 * Bodybuilding.com's Recipe JSON-LD names one of two authors, and writes "1
 * whole red onion" and "2.5 cup" where the page has "1 red onion" and "2½ cup".
 */
export class Bodybuilding extends AbstractScraper {
  static host() {
    return 'bodybuilding.com'
  }

  protected override readonly extractors = {
    author: (prevValue) => texts(this.$, '.bb-recipe-author-name')[0] ?? prevValue ?? null,
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, { item: '.bb-recipe__ingredient-list-item' }),
  } satisfies ScraperExtractors
}
