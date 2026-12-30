import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

/**
 * NRK credits the recipe's author in a source line below the steps ("Kilde:
 * Gino D'Acampo i TV-programmet…") and names ingredient groups on the page.
 */
export class NRK extends AbstractScraper {
  static host() {
    return 'nrk.no'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.recipe-aside .recipe-meta-title',
    item: '.recipe-aside .recipe-list:not(.recipe-list-meta) li',
  }

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const source = texts(this.$, '.caption-cite').find((text) => text.startsWith('Kilde:'))
    const author = prevValue || source?.replace(/^Kilde:\s*/, '')

    if (!author) throw new ExtractionFailedException('author')

    return author
  }
}
