import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { textGroups } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'

const LIST = {
  // The first heading is that of the whole list: "Ingrediënten voor 4 personen".
  heading: '#ingredienten h2:not(:first-of-type)',
  item: '#ingredienten li',
}

/** The last group of some lists is what to bake with: "Bakvorm 20x20cm". */
const EQUIPMENT = 'Materiaal'

/**
 * Uit Paulines Keuken's Recipe JSON-LD has ingredients with the amount last
 * ("witte chocolade 150gr") and the heading of the method as a step.
 */
export class UitPaulinesKeuken extends AbstractScraper {
  static host() {
    return 'uitpaulineskeuken.nl'
  }

  protected override readonly extractors = {
    equipment: () =>
      new Set(
        textGroups(this.$, LIST).flatMap(({ name, items }) => (name === EQUIPMENT ? items : [])),
      ),
    ingredients: (prevValue: RecipeFields['ingredients'] | undefined) =>
      readPageIngredients(this.$, prevValue, LIST).filter(({ name }) => name !== EQUIPMENT),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.preparation-list li',
  }
}
