import { AbstractScraper } from '@/abstract-scraper'

/**
 * Scraper for wholefoodsmarket.com. The Structured Data covers every field,
 * and the recipes credit no author. The class exists so wholefoodsmarket.co.uk
 * can alias it.
 */
export class WholeFoodsMarket extends AbstractScraper {
  static host() {
    return 'wholefoodsmarket.com'
  }
}
