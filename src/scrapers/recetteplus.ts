import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

/** Recette Plus lists the utensils a recipe uses on the page ("1 Dénoyauteur"). */
export class RecettePlus extends AbstractScraper {
  static host() {
    return 'recette.plus'
  }

  protected override readonly extractors = {
    equipment: this.equipment.bind(this),
  } satisfies ScraperExtractors

  protected equipment(): RecipeFields['equipment'] {
    return new Set(texts(this.$, '.ustensiles-item .ustensiles-info'))
  }
}
