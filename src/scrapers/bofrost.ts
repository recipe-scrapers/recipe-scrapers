import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { readPageIngredients } from '@/utils/ingredients'
import { readLabelledNutrients } from '@/utils/nutrients'

/**
 * bofrost's Structured Data leaves out every ingredient that bofrost sells
 * itself, and has only the serving size of the nutrition table. The page has
 * both. The table's salt is not sodium, so it is left out.
 */
export class Bofrost extends AbstractScraper {
  static host() {
    return 'bofrost.de'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
    nutrients: this.nutrients.bind(this),
  } satisfies ScraperExtractors

  /** The page has a hidden list for every other number of servings. */
  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    return readPageIngredients(this.$, prevValue, {
      item: '.ingredient-group-list:not(.hidden) .serving-group',
      exclude: '.onlyForAria, .col-buttons, .layer-product-details, .modal',
    })
  }

  protected nutrients(prevValue: RecipeFields['nutrients'] | undefined): RecipeFields['nutrients'] {
    const nutrients = readLabelledNutrients(this.$, {
      row: '.recipe-nutrations .row',
      cell: '.recipe-nutrations-item',
      labels: {
        Kalorien: 'calories',
        Fett: 'fatContent',
        'Gesättigte Fette': 'saturatedFatContent',
        Kohlenhydrate: 'carbohydrateContent',
        Zucker: 'sugarContent',
        Eiweiß: 'proteinContent',
      },
    })

    return new Map([...(prevValue ?? []), ...nutrients])
  }
}
