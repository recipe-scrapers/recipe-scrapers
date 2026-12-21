import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { normalizeString } from '@/utils/parsing'

/**
 * Headbanger's Kitchen's WebSite Structured Data names the site
 * "Headbangerskitchen"; its `og:site_name` has the spelling the site uses.
 */
export class HeadbangersKitchen extends AbstractScraper {
  static host() {
    return 'headbangerskitchen.com'
  }

  protected override readonly extractors = {
    siteName: this.siteName.bind(this),
  } satisfies ScraperExtractors

  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    const siteName = normalizeString(this.$('meta[property="og:site_name"]').attr('content'))
    return siteName || prevValue || null
  }
}
