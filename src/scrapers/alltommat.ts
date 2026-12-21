import { AbstractScraper } from '@/abstract-scraper'

/** Allt om Mat names each ingredient list ("Potatismos", "Sås") in an `h2`. */
export class AlltOmMat extends AbstractScraper {
  static host() {
    return 'alltommat.se'
  }

  protected override readonly ingredientGroupStructure = {
    heading: '.ingredients-section h2',
    item: '.ingredients-list li',
  }
}
