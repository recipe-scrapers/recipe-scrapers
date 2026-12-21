import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'

/**
 * Primal Edge Health's Recipe JSON-LD carries mojibake before vulgar
 * fractions ("1Â¼ cups"): UTF-8 read as Latin-1. The stray "Â" is removed.
 */
export class PrimalEdgeHealth extends AbstractScraper {
  static host() {
    return 'primaledgehealth.com'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
  } satisfies ScraperExtractors

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    if (!prevValue) {
      throw new NoIngredientsFoundException()
    }

    return prevValue.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, value: item.value.replaceAll('\u00c2', '') })),
    }))
  }
}
