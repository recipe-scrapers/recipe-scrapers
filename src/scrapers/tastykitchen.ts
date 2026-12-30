import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { readPageIngredients } from '@/utils/ingredients'

/**
 * Tasty Kitchen's microdata uses `ingredient` and `instructions`, which are not
 * Recipe properties. The page publishes no site name; this one is from its
 * title.
 */
export class TastyKitchen extends AbstractScraper {
  static host() {
    return 'tastykitchen.com'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, { item: 'ul.ingredients li' }),
    siteName: (prevValue) => prevValue || 'Tasty Kitchen',
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '[itemprop="instructions"] p',
  }
}
