import { AbstractScraper } from '@/abstract-scraper'

/**
 * Culy names ingredient groups in `h3` headings. Its Recipe JSON-LD folds the
 * article's introduction into the steps, so steps come from the numbered list.
 */
export class Culy extends AbstractScraper {
  static host() {
    return 'culy.nl'
  }

  protected override readonly ingredientGroupStructure = {
    heading: '.ingredients h3',
    item: '.ingredients ul li',
  }

  protected override readonly instructionStructure = {
    item: 'article ol li',
  }
}
