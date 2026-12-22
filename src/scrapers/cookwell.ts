import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'

/**
 * Per-serving macros in the page's embedded app data, escaped inside a
 * script string: `{\"calories\":970,\"carbohydrates\":100,\"fat\":60,…}`.
 */
const MACROS_PATTERN =
  /\{\\"calories\\":(\d+),\\"carbohydrates\\":(\d+),\\"fat\\":(\d+),\\"protein\\":(\d+)\}/

/**
 * CookWell's Recipe JSON-LD gives only calories. Carbohydrates, fat and
 * protein are in the app data embedded in the page.
 */
export class CookWell extends AbstractScraper {
  static host() {
    return 'cookwell.com'
  }

  protected override readonly extractors = {
    siteName: this.siteName.bind(this),
    nutrients: this.nutrients.bind(this),
  } satisfies ScraperExtractors

  /**
   * The page publishes no site name; this one is from its title suffix. A
   * site name describes the Host, so the Scraper may state it.
   */
  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    return prevValue || 'CookWell'
  }

  protected nutrients(prevValue: RecipeFields['nutrients'] | undefined): RecipeFields['nutrients'] {
    const nutrients = new Map(prevValue)
    const match = this.$('script')
      .toArray()
      .map((script) => MACROS_PATTERN.exec(this.$(script).text()))
      .find((result) => result !== null)

    if (!match) return nutrients

    const [, calories, carbohydrates, fat, protein] = match

    if (!nutrients.has('calories')) nutrients.set('calories', `${calories} calories`)
    nutrients.set('carbohydrateContent', `${carbohydrates} g`)
    nutrients.set('fatContent', `${fat} g`)
    nutrients.set('proteinContent', `${protein} g`)

    return nutrients
  }
}
