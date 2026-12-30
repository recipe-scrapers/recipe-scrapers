import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

/** Beyond Frosting lists equipment as product cards in its Tasty Recipes card. */
export class BeyondFrosting extends AbstractScraper {
  static host() {
    return 'beyondfrosting.com'
  }

  protected override readonly extractors = {
    equipment: this.equipment.bind(this),
  } satisfies ScraperExtractors

  protected equipment(): RecipeFields['equipment'] {
    return new Set(texts(this.$, '.tasty-recipes-equipment .tasty-link-card p'))
  }
}
