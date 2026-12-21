import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

/**
 * Stay Snatched credits the WordPress account ("staysnatched") as the
 * Recipe's author, while the WP Recipe Maker card names the cook.
 */
export class StaySnatched extends AbstractScraper {
  static host() {
    return 'staysnatched.com'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
  } satisfies ScraperExtractors

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const [cardAuthor] = texts(this.$, '.wprm-recipe-author')

    if (cardAuthor) return cardAuthor
    if (prevValue) return prevValue

    throw new ExtractionFailedException('author')
  }
}
