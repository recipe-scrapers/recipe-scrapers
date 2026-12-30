import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

/** Rosanna Pansino publishes no Recipe Structured Data. */
export class RosannaPansino extends AbstractScraper {
  static host() {
    return 'rosannapansino.com'
  }

  protected override readonly extractors = {
    description: () =>
      requiredText(this.$, '.recipe-main-image-caption p:not(:has(> em))', 'description'),
    ingredients: (prevValue) => readPageIngredients(this.$, prevValue, { item: '.recipe-left li' }),
    title: () => requiredText(this.$, '.section-header__title', 'title'),
    yields: () =>
      parseYields(
        requiredText(this.$, '.recipe-main-image-caption em:contains("Makes")', 'yields'),
      ),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.recipe-right li',
  }
}
