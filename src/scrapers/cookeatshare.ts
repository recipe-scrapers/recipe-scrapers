import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'

/** CookEatShare's Recipe JSON-LD joins all steps, and names no site. */
export class CookEatShare extends AbstractScraper {
  static host() {
    return 'cookeatshare.com'
  }

  protected override readonly extractors = {
    siteName: (prevValue) => prevValue || 'CookEatShare',
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '#directions .instruction',
  }
}
