import { AbstractScraper } from '@/abstract-scraper'

/**
 * Dagelijkse kost's Recipe JSON-LD holds only part of the method. The page
 * lists every step under section headings ("De bouillon"), and renders the
 * whole method twice for different layouts, so only the first is read.
 */
export class DagelijkseKost extends AbstractScraper {
  static host() {
    return 'dagelijksekost.vrt.be'
  }

  protected override readonly instructionStructure = {
    scope: '[data-testid="instructions-web"]',
    heading: 'h3',
    item: '[data-testid="recipe-instruction"] .MuiTypography-bodyLarge',
  }
}
