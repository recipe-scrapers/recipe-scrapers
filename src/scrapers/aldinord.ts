import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'

/**
 * ALDI Nord publishes the method as one string, which generic extraction can
 * only split at every sentence. The page shows the real steps. It publishes
 * no site name; this one is from its title.
 */
export class AldiNord extends AbstractScraper {
  static host() {
    return 'aldi-nord.de'
  }

  protected override readonly extractors = {
    siteName: this.siteName.bind(this),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.preparationstep .rte',
  }

  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    return prevValue || 'ALDI Nord'
  }
}
