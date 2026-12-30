import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

/**
 * Mundo de Receitas Bimby's microdata credits every recipe to "RECEITA PARA A
 * BIMBY ®", while the page names the member who posted it. Group headings
 * ("Recheio", "Puré") are only in the markup, and the site name is nowhere.
 */
export class MundoDeReceitasBimby extends AbstractScraper {
  static host() {
    return 'mundodereceitasbimby.com.pt'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
    siteName: this.siteName.bind(this),
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '#ingredient-section p.h5',
    item: '#ingredient-section li',
  }

  /** "Inserir título" is what the site shows for a heading the author left empty. */
  protected override readonly instructionStructure = {
    heading: '#preparationSteps h5:not(:contains("Inserir título"))',
    item: '#preparationSteps li',
  }

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const [member] = texts(this.$, '#viewRecipeAuthor a')
    const author = member || prevValue

    if (!author) throw new ExtractionFailedException('author')

    return author
  }

  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    return prevValue || 'Mundo de Receitas Bimby'
  }
}
