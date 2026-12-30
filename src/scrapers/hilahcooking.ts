import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { normalizeString } from '@/utils/parsing'

/**
 * Hilah Cooking's Recipe Structured Data has no description. The page's meta
 * description, written for each recipe, has one.
 */
export class HilahCooking extends AbstractScraper {
  static host() {
    return 'hilahcooking.com'
  }

  protected override readonly extractors = {
    description: this.description.bind(this),
  } satisfies ScraperExtractors

  protected description(
    prevValue: RecipeFields['description'] | undefined,
  ): RecipeFields['description'] {
    const description =
      prevValue || normalizeString(this.$('meta[name="description"]').attr('content'))

    if (!description) throw new ExtractionFailedException('description')

    return description
  }
}
