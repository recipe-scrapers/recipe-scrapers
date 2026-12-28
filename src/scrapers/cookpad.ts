import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { parseMinutes } from '@/utils/parsing'

/** A recipe site with editions in many languages on one Host. */
export class Cookpad extends AbstractScraper {
  static host() {
    return 'cookpad.com'
  }

  protected override readonly extractors = {
    cookTime: this.cookTime.bind(this),
    totalTime: this.totalTime.bind(this),
  } satisfies ScraperExtractors

  protected cookTime(prevValue: RecipeFields['cookTime'] | undefined): RecipeFields['cookTime'] {
    return prevValue || this.pageTime()
  }

  /** The only time a page states is also its total, as in the Structured Data. */
  protected totalTime(prevValue: RecipeFields['totalTime'] | undefined): RecipeFields['totalTime'] {
    return prevValue || this.pageTime()
  }

  /**
   * The time beside the servings, such as "30分鐘". The Structured Data can
   * leave it out; when it has it, it calls it the cook time.
   */
  private pageTime(): number | null {
    const time = texts(this.$, '[id^="cooking_time_recipe_"]')[0]

    if (!time) return null

    try {
      return parseMinutes(time)
    } catch {
      return null
    }
  }
}
