import { AbstractScraper } from '@/abstract-scraper'

/**
 * Dobrú chuť names ingredient groups ("Knedličky", "Omáčka") in red titles.
 * Its Recipe JSON-LD joins several steps into one, so steps come from the
 * numbered procedure, without the quoted introduction above it.
 */
export class DobruChut extends AbstractScraper {
  static host() {
    return 'dobruchut.aktuality.sk'
  }

  protected override readonly ingredientGroupStructure = {
    heading: '.title-red-small',
    item: '.wrap',
  }

  protected override readonly instructionStructure = {
    item: '.procedure-list .item .text',
  }
}
