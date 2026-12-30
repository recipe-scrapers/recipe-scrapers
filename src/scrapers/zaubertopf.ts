import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

const INGREDIENTS = '.entry-content h2:contains("Zutaten")'

/**
 * mein ZauberTopf's Recipe JSON-LD splits ingredients at every comma ("1", "5
 * TL mittelscharfer Senf") and has no steps. The article has both.
 */
export class Zaubertopf extends AbstractScraper {
  static host() {
    return 'zaubertopf.de'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, { item: `${INGREDIENTS} ~ ul li` }),
    yields: (prevValue) =>
      prevValue || parseYields(requiredText(this.$, `${INGREDIENTS} + p`, 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.entry-content h2:contains("Zubereitung") ~ ol li',
  }
}
