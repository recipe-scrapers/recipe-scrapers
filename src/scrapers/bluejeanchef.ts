import { AbstractScraper } from '@/abstract-scraper'

/**
 * Blue Jean Chef's WP Recipe Maker cards name ingredient groups in `h5`
 * headings ("Crust:", "Filling:"), which the default WPRM selectors miss.
 */
export class BlueJeanChef extends AbstractScraper {
  static host() {
    return 'bluejeanchef.com'
  }

  protected override readonly ingredientGroupStructure = {
    heading: '.wprm-recipe-ingredient-group h5',
    item: '.wprm-recipe-ingredients li',
  }
}
