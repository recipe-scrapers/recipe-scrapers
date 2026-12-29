import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { removeMojibake } from '@/utils/ingredients'
import { normalizeString } from '@/utils/parsing'

/**
 * Food Fidelity's Recipe JSON-LD can carry mojibake in place of no-break
 * spaces ("2/3 cupÂ orange juice") and can leave out the description, which
 * the page's `og:description` has.
 */
export class FoodFidelity extends AbstractScraper {
  static host() {
    return 'foodfidelity.com'
  }

  protected override readonly extractors = {
    description: this.description.bind(this),
    ingredients: this.ingredients.bind(this),
  } satisfies ScraperExtractors

  protected description(
    prevValue: RecipeFields['description'] | undefined,
  ): RecipeFields['description'] {
    const description =
      prevValue || normalizeString(this.$('meta[property="og:description"]').attr('content'))

    if (!description) throw new ExtractionFailedException('description')

    return description
  }

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    if (!prevValue) throw new NoIngredientsFoundException()

    return removeMojibake(prevValue)
  }
}
