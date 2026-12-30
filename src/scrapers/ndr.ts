import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { textLines } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'

/**
 * NDR's Recipe JSON-LD joins paragraphs without a space ("vorheizen.Den Teig")
 * and leaves out the ingredient groups. On the page, the steps of each group
 * follow its ingredients.
 */
export class NDR extends AbstractScraper {
  static host() {
    return 'ndr.de'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: 'div.recipe > h2:has(+ .ingredients):not(:contains("Zutaten:"))',
        item: 'div.recipe .ingredient',
      }),
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected instructions(): RecipeFields['instructions'] {
    const steps = this.$('div.recipe > .ingredients')
      .toArray()
      // The next heading starts another group, a tip or the nutrition facts.
      .flatMap((list) => textLines(this.$, this.$(list).nextUntil('h2').filter('p')))

    if (steps.length > 0) return stringsToInstructions(steps)

    throw new ExtractionFailedException('instructions')
  }
}
