import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { normalizeString } from '@/utils/parsing'

/**
 * EAT SMARTER's Structured Data names the site in capitals ("EAT SMARTER");
 * its `og:site_name` names the edition ("Eat Smarter USA").
 */
export class EatSmarter extends AbstractScraper {
  static host() {
    return 'eatsmarter.com'
  }

  protected override readonly extractors = {
    siteName: this.siteName.bind(this),
  } satisfies ScraperExtractors

  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    const siteName = normalizeString(this.$('meta[property="og:site_name"]').attr('content'))
    return siteName || prevValue || null
  }
}
