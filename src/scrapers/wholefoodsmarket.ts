import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'

/**
 * Scraper for wholefoodsmarket.com, also aliased by wholefoodsmarket.co.uk.
 * The Structured Data covers every field except the author.
 */
export class WholeFoodsMarket extends AbstractScraper {
  static host() {
    return 'wholefoodsmarket.com'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
  } satisfies ScraperExtractors

  /**
   * A first-party publisher: Whole Foods Market makes these recipes in-house, and the
   * page credits no one, so the company is the Author
   * (docs/adr/0001-unpublished-fields-are-absent.md). A credit the page
   * publishes wins.
   */
  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    return prevValue || 'Whole Foods Market'
  }
}
