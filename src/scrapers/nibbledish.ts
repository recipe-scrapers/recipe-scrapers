import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { readPageIngredients } from '@/utils/ingredients'

/** NibbleDish's Recipe JSON-LD joins all ingredients, and all steps, without a space. */
export class NibbleDish extends AbstractScraper {
  static host() {
    return 'nibbledish.com'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: '.recipe-ingredients li',
      }),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.recipe-instructions li',
  }
}
