import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText } from '@/utils/dom'

/**
 * Kroll's Korner credits the site ("Krolls Korner") as the Recipe's author,
 * while the WP Recipe Maker card names the cook.
 */
export class KrollsKorner extends AbstractScraper {
  static host() {
    return 'krollskorner.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.wprm-recipe-author', 'author'),
  } satisfies ScraperExtractors
}
