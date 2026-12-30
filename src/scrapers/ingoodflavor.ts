import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

/**
 * In Good Flavor credits the site as the Recipe's author, while the recipe
 * card names the cook. Its Structured Data has no ingredient groups.
 */
export class InGoodFlavor extends AbstractScraper {
  static host() {
    return 'ingoodflavor.com'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.dr-unordered-list .dr-title',
    item: '.dr-ingredient-name',
  }

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const [byline] = texts(this.$, '.dr-byline', '.dr-meta-title')
    const author = byline || prevValue

    if (!author) throw new ExtractionFailedException('author')

    return author
  }
}
