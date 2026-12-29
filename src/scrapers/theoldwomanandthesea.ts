import { AbstractScraper } from '@/abstract-scraper'

/**
 * The Old Woman and the Sea writes its Tasty Recipes ingredients as
 * paragraphs under `h4` group headings, not as lists.
 */
export class TheOldWomanAndTheSea extends AbstractScraper {
  static host() {
    return 'theoldwomanandthesea.com'
  }

  protected override readonly ingredientGroupStructure = {
    heading: '.tasty-recipes-ingredients-body h4',
    item: '.tasty-recipes-ingredients-body p',
  }
}
