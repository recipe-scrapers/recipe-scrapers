import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textGroups, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { groupsToInstructions, stringsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { stripStepNumber } from '@/utils/parsing'

const CONTENT = '.entry-content'

/** A step in the text of the recipe: "1- Versez le porridge dans un bol." */
const NUMBERED = /^\d+- /

/** chefNini has the property names of microdata without the Recipe they belong to. */
export class ChefNini extends AbstractScraper {
  static host() {
    return 'chefnini.com'
  }

  protected override readonly extractors = {
    description: () => requiredText(this.$, `${CONTENT} [itemprop="description"]`, 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${CONTENT} p:has(+ ul > [itemprop="ingredients"])`,
        item: `${CONTENT} [itemprop="ingredients"]`,
      }),
    instructions: this.instructions.bind(this),
    title: () => requiredText(this.$, 'h1.single-post-title', 'title'),
    yields: () =>
      // "Pour 1 grand bol :"
      parseYields(
        requiredText(this.$, `${CONTENT} [itemprop="recipeYield"]`, 'yields').replace(
          /^Pour |\s*:$/g,
          '',
        ),
      ),
  } satisfies ScraperExtractors

  protected instructions(): RecipeFields['instructions'] {
    const marked = texts(this.$, `${CONTENT} [itemprop="recipeInstructions"] p`)
    if (marked.length > 0) return stringsToInstructions(marked.map(stripStepNumber))

    const groups = textGroups(this.$, { heading: `${CONTENT} h3`, item: `${CONTENT} p` })

    return groupsToInstructions(
      groups.map(({ name, items }) => ({
        name,
        items: items.filter((item) => NUMBERED.test(item)).map(stripStepNumber),
      })),
    )
  }
}
