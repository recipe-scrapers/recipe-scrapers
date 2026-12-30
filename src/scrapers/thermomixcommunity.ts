import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

/**
 * Shared base for the Thermomix recipe communities. Their microdata credits
 * every recipe to the brand ("RECEITA PARA A BIMBY ®"), while the page names
 * the member who posted it. Ingredient Group headings are only in the markup.
 */
export abstract class ThermomixCommunity extends AbstractScraper {
  protected override readonly extractors: ScraperExtractors = {
    author: this.author.bind(this),
  }

  protected override readonly ingredientGroupStructure = {
    heading: '#ingredient-section p.h5',
    item: '#ingredient-section li',
  }

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const [member] = texts(this.$, '#viewRecipeAuthor a')
    const author = member || prevValue

    if (!author) throw new ExtractionFailedException('author')

    return author
  }
}
