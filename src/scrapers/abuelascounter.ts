import { AbstractScraper } from '@/abstract-scraper'

/**
 * Abuela's Cuban Counter names ingredient groups ("For the Filling") in list
 * items of its WPZOOM recipe card, which the Structured Data leaves out.
 */
export class AbuelasCounter extends AbstractScraper {
  static host() {
    return 'abuelascounter.com'
  }

  protected override readonly ingredientGroupStructure = {
    heading: '.ingredient-item-group-title',
    item: '.ingredient-item:not(.ingredient-item-group)',
  }
}
