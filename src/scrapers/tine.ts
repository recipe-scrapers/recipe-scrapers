import { AbstractScraper } from '@/abstract-scraper'

/**
 * TINE's Structured Data leaves out the ingredient groups ("Raita"), and has
 * no steps at all when the method has groups too.
 */
export class Tine extends AbstractScraper {
  static host() {
    return 'tine.no'
  }

  protected override readonly ingredientGroupStructure = {
    heading: '.o-recipe-ingredients--container__group h4',
    item: '.o-recipe-ingredients--container__list__element',
  }

  protected override readonly instructionStructure = {
    heading: '.o-recipe-steps--group__heading',
    item: '.o-recipe-steps--group__list__step',
  }
}
