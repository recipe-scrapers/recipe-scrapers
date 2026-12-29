import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { textGroups } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'

const CARD = '.tasty-recipes-ingredients-body'

/**
 * A Healthy Slice of Life writes some ingredient lists as paragraphs. Tasty
 * Recipes then publishes broken Structured Data: several ingredients joined
 * into one, and "1.5 tsp" cut to "5 tsp". The recipe card has the full list.
 */
export class AHealthySliceOfLife extends AbstractScraper {
  static host() {
    return 'ahealthysliceoflife.com'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
  } satisfies ScraperExtractors

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    // Beside a list, a paragraph is a heading; without one, it is an ingredient.
    const hasList = this.$(`${CARD} li`).length > 0
    const groups = textGroups(this.$, {
      scope: CARD,
      heading: hasList ? 'h4, p:not(li p)' : 'h4',
      item: hasList ? 'li' : 'p',
    })

    if (groups.length > 0) {
      return groups.map(({ name, items }) =>
        createIngredientGroup(name, items.map(createIngredientItem)),
      )
    }

    if (prevValue) return prevValue

    throw new NoIngredientsFoundException()
  }
}
