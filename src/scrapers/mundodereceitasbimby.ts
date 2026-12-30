import type { ScraperExtractors } from '@/abstract-scraper'

import { ThermomixCommunity } from './thermomixcommunity'

/** Mundo de Receitas Bimby publishes no site name. */
export class MundoDeReceitasBimby extends ThermomixCommunity {
  static host() {
    return 'mundodereceitasbimby.com.pt'
  }

  protected override readonly extractors: ScraperExtractors = {
    author: this.author.bind(this),
    siteName: (prevValue) => prevValue || 'Mundo de Receitas Bimby',
  }

  /** "Inserir título" is what the site shows for a heading the author left empty. */
  protected override readonly instructionStructure = {
    heading: '#preparationSteps h5:not(:contains("Inserir título"))',
    item: '#preparationSteps li',
  }
}
