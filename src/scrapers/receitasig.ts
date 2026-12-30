import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText } from '@/utils/dom'
import { parseYields } from '@/utils/parse-yields'

/** Receitas iG's microdata has no yield, and the heading of the steps as a step. */
export class ReceitasIG extends AbstractScraper {
  static host() {
    return 'receitas.ig.com.br'
  }

  protected override readonly extractors = {
    // "Por Fabiana Badra, foodstylist"
    author: () =>
      requiredText(this.$, '.receita .autor', 'author', 'i')
        .replace(/^Por\s+/i, '')
        .replace(/,$/, ''),
    yields: () =>
      parseYields(requiredText(this.$, '.receita .box-info-rendimento p:last-child', 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.receita .txt-modo-preparo',
  }
}
