import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { readPageIngredients } from '@/utils/ingredients'

/**
 * The Happy Foodie publishes no ingredients in its Recipe JSON-LD, and joins
 * the paragraphs of the method. Both are on the page.
 */
export class TheHappyFoodie extends AbstractScraper {
  static host() {
    return 'thehappyfoodie.co.uk'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.hf-ingredients__container tr.heading',
        item: '.hf-ingredients__container tr:not(.heading)',
      }),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.hf-method__text p',
  }
}
