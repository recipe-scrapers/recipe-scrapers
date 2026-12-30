import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, textLines, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { stripLeadingBullet } from '@/utils/parsing'

const CONTENT = '.entry-content'

/** FEL!X KITCHEN publishes no Recipe Structured Data. Beside each step are its ingredients. */
export class FelixKitchen extends AbstractScraper {
  static host() {
    return 'felix.kitchen'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.byline .author', 'author'),
    category: () => new Set(texts(this.$, '.entry-footer .cat-links a')),
    ingredients: () =>
      groupsToIngredients([
        { name: null, items: textLines(this.$, `${CONTENT} p.rp`).map(stripLeadingBullet) },
      ]),
    keywords: () => new Set(texts(this.$, '.entry-footer .tags-links a')),
    title: () => requiredText(this.$, 'h1.entry-title', 'title'),
    yields: () => {
      const [amount] = texts(this.$, `${CONTENT} > p > strong:contains("Portion")`)
      return amount ? parseYields(amount) : null
    },
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    // A picture of a chili says how hot the dish is.
    item: `${CONTENT} .wp-block-column:has(> .has-drop-cap) > p:not(:has(img))`,
    // The number of the step.
    exclude: '.has-drop-cap > mark:first-child',
  }
}
