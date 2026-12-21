import { AbstractScraper } from '@/abstract-scraper'

/** Tesco Real Food names ingredient groups ("For the herb sauce") in subheadings. */
export class RealFoodTesco extends AbstractScraper {
  static host() {
    return 'realfood.tesco.com'
  }

  protected override readonly ingredientGroupStructure = {
    heading: 'h3.recipe-detail__subheading',
    item: 'li.recipe-detail__list-item',
  }
}
