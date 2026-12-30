import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { optionalMinutes } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'

const INGREDIENT = '#ingredient_list tbody tr'

/**
 * RecipeLand's Recipe JSON-LD lists ingredients without their amounts and
 * groups, and writes minutes as months ("P20M").
 */
export class RecipeLand extends AbstractScraper {
  static host() {
    return 'recipeland.com'
  }

  protected override readonly extractors = {
    cookTime: () => this.time('Cook'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${INGREDIENT}:has(th)`,
        item: `${INGREDIENT}:not(:has(th))`,
        // The last cell links to photos, with a "*" for some ingredients.
        exclude: '.text-primary',
      }),
    prepTime: () => this.time('Prep'),
    totalTime: () => this.time('Ready'),
  } satisfies ScraperExtractors

  private time(label: string): number | null {
    return optionalMinutes(this.$, `#recipe .rounded-circle:has(h3:contains("${label}"))`, 'h3')
  }
}
