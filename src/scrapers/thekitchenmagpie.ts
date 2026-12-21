import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { normalizeString, splitToList } from '@/utils/parsing'

/**
 * The Kitchen Magpie lists equipment as a comma-separated "Equipment" entry
 * among the recipe card's details, not as WP Recipe Maker equipment.
 */
export class TheKitchenMagpie extends AbstractScraper {
  static host() {
    return 'thekitchenmagpie.com'
  }

  protected override readonly extractors = {
    equipment: this.equipment.bind(this),
  } satisfies ScraperExtractors

  protected equipment(): RecipeFields['equipment'] {
    const label = this.$('.wprm-recipe-details-container dt')
      .toArray()
      .find((element) => normalizeString(this.$(element).text()) === 'Equipment')

    if (!label) return new Set()

    return new Set(splitToList(this.$(label).next('dd').text(), ','))
  }
}
