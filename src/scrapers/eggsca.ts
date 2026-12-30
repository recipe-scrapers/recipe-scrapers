import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { readPageIngredients } from '@/utils/ingredients'

/**
 * Eggs.ca's Recipe JSON-LD misspells `recipeInstructions`, and leaves out the
 * metric amounts and the groups that the page has.
 */
export class EggsCa extends AbstractScraper {
  static host() {
    return 'eggs.ca'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.ingredients__sectionHeading',
        item: '.ingredients__wrap .ingredient',
      }),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    heading: '.steps__sectionHeading',
    item: '.steps__step .step__content',
  }
}
