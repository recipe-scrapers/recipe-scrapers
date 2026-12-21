import { AbstractScraper } from '@/abstract-scraper'

/** Ricette per Bimby labels ingredient groups ("Per la carne") in the ingredient list. */
export class RicettePerBimby extends AbstractScraper {
  static host() {
    return 'ricetteperbimby.it'
  }

  protected override readonly ingredientGroupStructure = {
    heading: '.ricetta-ingredienti .label',
    item: '.ricetta-ingredienti .ingrediente',
  }
}
