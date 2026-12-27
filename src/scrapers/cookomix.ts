import { AbstractScraper } from '@/abstract-scraper'

/**
 * Cookomix's Recipe JSON-LD lists each Thermomix action ("Ajout
 * d'ingrédient") as its own step, so steps come from the page's list.
 */
export class Cookomix extends AbstractScraper {
  static host() {
    return 'cookomix.com'
  }

  protected override readonly instructionStructure = {
    item: '.instructions.dsb-select > ol > li',
    // the step number, drawn on the page and hidden from screen readers
    exclude: '.cx-fiche__numero',
  }
}
