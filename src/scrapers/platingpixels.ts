import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { isString } from '@/utils'
import { normalizeString } from '@/utils/parsing'

/**
 * Plating Pixels credits the site as the Recipe's author. The recipe card
 * names the cook as bare text after a bold label: `<strong>Author:</strong>
 * Matt Ivan`.
 */
export class PlatingPixels extends AbstractScraper {
  static host() {
    return 'platingpixels.com'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
  } satisfies ScraperExtractors

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const label = this.$('strong')
      .toArray()
      .find((element) => normalizeString(this.$(element).text()) === 'Author:')
    const next = label?.next
    const cardAuthor =
      next && 'data' in next && isString(next.data) ? normalizeString(next.data) : ''

    if (cardAuthor) return cardAuthor
    if (prevValue) return prevValue

    throw new ExtractionFailedException('author')
  }
}
