import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'

/** The block with both lists; other blocks on the page have neither. */
const RECIPE = '.sqs-html-content:has(ol)'

/**
 * Owen Han's site publishes no Recipe Structured Data. A recipe is a post of
 * two lists, and he writes all of them.
 */
export class OwenHan extends AbstractScraper {
  static host() {
    return 'owen-han.com'
  }

  protected override readonly extractors = {
    author: () => 'Owen Han',
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        scope: RECIPE,
        heading: 'p:has(> strong)',
        item: 'ul li',
      }),
    title: () => requiredText(this.$, 'h1.entry-title', 'title'),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    scope: RECIPE,
    item: 'ol li',
  }
}
