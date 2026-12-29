import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { recoverIngredientGroups } from '@/utils/ingredients'

/** 만개의레시피, a Korean recipe site. Its mobile Host has other markup. */
export class TenThousandRecipe extends AbstractScraper {
  static host() {
    return '10000recipe.com'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
  } satisfies ScraperExtractors

  /**
   * The page's Ingredient Groups, which the Structured Data leaves out. The
   * site writes their names in brackets, as in "[양념장]" (sauce).
   */
  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    // The mobile page's cooking tools have the same markup, but no group name.
    const groups = recoverIngredientGroups(this.$, prevValue, {
      heading: '#divConfirmedMaterialArea .ready_ingre3_tt, .view3_ingre dt > span',
      item: '#divConfirmedMaterialArea li, .view3_ingre:has(dt) .ingre_list li',
    })

    return groups.map(({ name, items }) => ({
      name: name?.replace(/^\[(.+)\]$/, '$1') ?? null,
      items,
    }))
  }
}
