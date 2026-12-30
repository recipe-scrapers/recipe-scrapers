import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { NoIngredientsFoundException } from '@/exceptions'
import type { IngredientGroup, RecipeFields } from '@/types/recipe.interface'
import {
  createIngredientGroup,
  createIngredientItem,
  flattenIngredients,
} from '@/utils/ingredients'

/** A heading typed as an ingredient: capitals and no amount, such as "FOR THE PASTRY". */
const GROUP_HEADING = /^(?=.*\p{Lu})[^\p{Ll}\d]+$/u

/**
 * TasteAtlas lists ingredient group headings among its Structured Data
 * ingredients, in capitals. The page's markup has no ingredients at all, and
 * no site name.
 */
export class TasteAtlas extends AbstractScraper {
  static host() {
    return 'tasteatlas.com'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
    siteName: this.siteName.bind(this),
  } satisfies ScraperExtractors

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const groups: IngredientGroup[] = [createIngredientGroup(null)]

    for (const value of flattenIngredients(prevValue ?? [])) {
      if (GROUP_HEADING.test(value)) {
        groups.push(createIngredientGroup(value))
      } else {
        groups.at(-1)?.items.push(createIngredientItem(value))
      }
    }

    const filled = groups.filter((group) => group.items.length > 0)

    if (filled.length === 0) throw new NoIngredientsFoundException()

    return filled
  }

  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    return prevValue || 'TasteAtlas'
  }
}
