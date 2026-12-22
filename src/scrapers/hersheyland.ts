import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'

const SITE_NAME = 'Hersheyland'

/** The company behind Hersheyland, which makes its recipes in-house. */
const PUBLISHER = 'The Hershey Company'

/**
 * Scraper for hersheyland.com. The Structured Data names no site, and the
 * equipment list appears only on the page. Recipes credit no author.
 */
export class HersheyLand extends AbstractScraper {
  static host() {
    return 'hersheyland.com'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
    equipment: this.equipment.bind(this),
    siteName: this.siteName.bind(this),
  } satisfies ScraperExtractors

  /**
   * A first-party publisher: Hershey makes these recipes in-house, and the
   * page credits no one, so the company is the Author
   * (docs/adr/0001-unpublished-fields-are-absent.md). A credit the page
   * publishes wins.
   */
  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    return prevValue || PUBLISHER
  }

  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    return prevValue || SITE_NAME
  }

  /** Reads the "Equipment Needed" list above the directions. */
  protected equipment(): RecipeFields['equipment'] {
    const names = texts(this.$, '.equipment-item span.h6')

    if (names.length === 0) {
      throw new ExtractionFailedException('equipment')
    }

    return new Set(names)
  }
}
