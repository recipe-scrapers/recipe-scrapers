import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

/** Fatto in casa da Benedetta lists the tools a recipe uses by name on the page. */
export class FattoInCasaDaBenedetta extends AbstractScraper {
  static host() {
    return 'fattoincasadabenedetta.it'
  }

  protected override readonly extractors = {
    equipment: this.equipment.bind(this),
  } satisfies ScraperExtractors

  protected equipment(): RecipeFields['equipment'] {
    return new Set(texts(this.$, 'p.name'))
  }
}
