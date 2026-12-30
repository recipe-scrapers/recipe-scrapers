import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { readPageIngredients } from '@/utils/ingredients'

/** gesund + aktiv's Recipe JSON-LD has no ingredients. */
export class GesundAktiv extends AbstractScraper {
  static host() {
    return 'gesund-aktiv.com'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: '.news-recipes-indgredients li',
      }),
  } satisfies ScraperExtractors
}
