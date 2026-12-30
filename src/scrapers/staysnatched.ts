import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText } from '@/utils/dom'

/**
 * Stay Snatched credits the WordPress account ("staysnatched") as the
 * Recipe's author, while the WP Recipe Maker card names the cook.
 */
export class StaySnatched extends AbstractScraper {
  static host() {
    return 'staysnatched.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.wprm-recipe-author', 'author'),
  } satisfies ScraperExtractors
}
