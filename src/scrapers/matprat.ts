import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { readLabelledNutrients } from '@/utils/nutrients'

/**
 * MatPrat's Structured Data leaves out the ingredient groups, the nutrition
 * table and the site name. The site name is from the page title.
 */
export class MatPrat extends AbstractScraper {
  static host() {
    return 'matprat.no'
  }

  protected override readonly extractors = {
    nutrients: this.nutrients.bind(this),
    siteName: this.siteName.bind(this),
  } satisfies ScraperExtractors

  /** The page repeats the list, outside `.recipe-ingredients`, for small screens. */
  protected override readonly ingredientGroupStructure = {
    heading: '.recipe-ingredients .ingredient-section-title',
    item: '.recipe-ingredients .ingredientsList li',
  }

  protected nutrients(prevValue: RecipeFields['nutrients'] | undefined): RecipeFields['nutrients'] {
    if (prevValue && prevValue.size > 0) return prevValue

    return readLabelledNutrients(this.$, {
      row: '.recipe-nutritions__table-cell',
      cell: 'td',
      labels: {
        Energi: 'calories',
        Fett: 'fatContent',
        Karbohydrater: 'carbohydrateContent',
        Protein: 'proteinContent',
      },
    })
  }

  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    return prevValue || 'MatPrat'
  }
}
