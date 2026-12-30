import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { readPageIngredients } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'
import { normalizeString } from '@/utils/parsing'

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

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const steps = this.$('div.recipe > .ingredients')
      .toArray()
      .flatMap((list) => {
        // The next heading starts another group, a tip or the nutrition facts.
        const $method = this.$(list).nextUntil('h2').filter('p').clone()
        $method.find('br').replaceWith('\n')

        return $method.toArray().flatMap((paragraph) => this.$(paragraph).text().split('\n'))
      })
      .map(normalizeString)
      .filter(Boolean)

    if (steps.length > 0) return stringsToInstructions(steps)
    if (prevValue) return prevValue

    throw new ExtractionFailedException('instructions')
  }
}
