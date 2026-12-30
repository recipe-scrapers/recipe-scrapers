import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { readPageIngredients } from '@/utils/ingredients'

const INGREDIENTS = '.suroviny'

/** Varecha's Recipe JSON-LD has amounts after the ingredients, and no groups. */
export class VarechaPravda extends AbstractScraper {
  static host() {
    return 'varecha.pravda.sk'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${INGREDIENTS} .recipe-ingredients__group`,
        item: `${INGREDIENTS} .recipe-ingredients__row`,
      }),
  } satisfies ScraperExtractors
}
