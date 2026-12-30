import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'

/**
 * Cookies and Cups credits the site ("Cookies &amp; Cups") as the Recipe's
 * author, while the post byline names the baker. Its Tasty Recipes steps link
 * the equipment they use ("Grease a 10-inch cast iron skillet"), and those
 * links are the only equipment list.
 */
export class CookiesAndCups extends AbstractScraper {
  static host() {
    return 'cookiesandcups.com'
  }

  protected override readonly extractors = {
    author: () =>
      requiredText(this.$, '.post-author-detail.post-author-by .entry-author-name a', 'author'),
    equipment: this.equipment.bind(this),
  } satisfies ScraperExtractors

  /** Tasty Links in the steps, in order of first use. */
  protected equipment(): RecipeFields['equipment'] {
    return new Set(texts(this.$, '.tasty-recipes-instructions-body ol li a.tasty-link'))
  }
}
