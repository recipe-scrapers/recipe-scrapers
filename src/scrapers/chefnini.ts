import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { stripStepNumber } from '@/utils/parsing'

const CONTENT = '.entry-content'

/** chefNini has the property names of microdata without the Recipe they belong to. */
export class ChefNini extends AbstractScraper {
  static host() {
    return 'chefnini.com'
  }

  protected override readonly extractors = {
    description: () => requiredText(this.$, `${CONTENT} [itemprop="description"]`, 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: `${CONTENT} [itemprop="ingredients"]`,
      }),
    instructions: () =>
      groupsToInstructions([
        {
          name: null,
          items: texts(this.$, `${CONTENT} [itemprop="recipeInstructions"] p`).map(stripStepNumber),
        },
      ]),
    title: () => requiredText(this.$, 'h1.single-post-title', 'title'),
    yields: () =>
      parseYields(requiredText(this.$, `${CONTENT} [itemprop="recipeYield"]`, 'yields')),
  } satisfies ScraperExtractors
}
