import { AbstractScraper } from '@/abstract-scraper'

/**
 * Lean and Green Recipes' Structured Data splits the steps at every comma
 * ("After browning the meat", "add the canned Diced tomatoes…"), so steps come
 * from the page.
 */
export class LeanAndGreenRecipes extends AbstractScraper {
  static host() {
    return 'leanandgreenrecipes.net'
  }

  protected override readonly instructionStructure = {
    item: '.views-field-field-recipe-instructions li',
  }
}
