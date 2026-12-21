import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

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
    author: this.author.bind(this),
    equipment: this.equipment.bind(this),
  } satisfies ScraperExtractors

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const [byline] = texts(this.$, '.post-author-detail.post-author-by .entry-author-name a')

    if (byline) return byline
    if (prevValue) return prevValue

    throw new ExtractionFailedException('author')
  }

  /** Tasty Links in the steps, in order of first use. */
  protected equipment(): RecipeFields['equipment'] {
    return new Set(texts(this.$, '.tasty-recipes-instructions-body ol li a.tasty-link'))
  }
}
