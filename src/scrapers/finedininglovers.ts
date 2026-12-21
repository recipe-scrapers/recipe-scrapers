import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { normalizeString } from '@/utils/parsing'

/**
 * Fine Dining Lovers publishes no site name in Structured Data or Open
 * Graph; the header's home link carries it as its title.
 */
export class FineDiningLovers extends AbstractScraper {
  static host() {
    return 'finedininglovers.com'
  }

  protected override readonly extractors = {
    siteName: this.siteName.bind(this),
  } satisfies ScraperExtractors

  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    const siteName = normalizeString(this.$('a[rel="home"][href="/"][title]').first().attr('title'))
    return siteName || prevValue || null
  }
}
