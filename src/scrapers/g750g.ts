import { AbstractScraper } from '@/abstract-scraper'

/**
 * 750g's Recipe JSON-LD runs each step's title into the previous step's
 * text. The page names each step ("Cuisson des carottes") above its
 * paragraphs.
 */
export class G750g extends AbstractScraper {
  static host() {
    return '750g.com'
  }

  protected override readonly instructionStructure = {
    heading: '.recipe-steps-title',
    item: '.recipe-steps-text p',
  }
}
