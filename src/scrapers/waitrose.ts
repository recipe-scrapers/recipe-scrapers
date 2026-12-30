import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { readPageIngredients } from '@/utils/ingredients'

/**
 * Waitrose's microdata puts the whole ingredient list in one `ingredients`
 * property, and its image address has no scheme ("//d1v30…"). The page
 * publishes no site name.
 */
export class Waitrose extends AbstractScraper {
  static host() {
    return 'waitrose.com'
  }

  protected override readonly extractors = {
    image: this.image.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, { item: '[itemprop="ingredients"] li' }),
    siteName: (prevValue) => prevValue || 'Waitrose',
  } satisfies ScraperExtractors

  protected image(prevValue: RecipeFields['image'] | undefined): RecipeFields['image'] {
    if (prevValue) return prevValue

    const source = this.$('img[itemprop="image"]').attr('src')

    if (!source) throw new ExtractionFailedException('image')

    return new URL(source, `https://${Waitrose.host()}`).href
  }
}
