import { AbstractScraper } from '@/abstract-scraper'

const INGREDIENTS = '#recipe-card ul[itemprop="recipeIngredient"]'

/** hassanchef marks each list of ingredients as one value, below its name. */
export class HassanChef extends AbstractScraper {
  static host() {
    return 'hassanchef.com'
  }

  protected override readonly ingredientGroupStructure = {
    heading: `#recipe-card p:has(+ ul[itemprop="recipeIngredient"])`,
    item: `${INGREDIENTS} > li`,
  }
}
