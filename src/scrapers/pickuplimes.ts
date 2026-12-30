import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { readPageIngredients } from '@/utils/ingredients'

/**
 * Pick Up Limes' Recipe JSON-LD converts amounts ("15.873 oz firm tofu", where
 * the page has "16 oz (450 g) firm tofu, pressed"), drops some of them, and has
 * no steps. The page has the full recipe, with ingredient groups.
 */
export class PickUpLimes extends AbstractScraper {
  static host() {
    return 'pickuplimes.com'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.ingredientlist h3',
        item: '.ingredientlist li',
        // Hidden until the reader switches to the gluten-free version.
        exclude: '.substitute',
      }),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.directionlist li:has(.direction)',
  }
}
