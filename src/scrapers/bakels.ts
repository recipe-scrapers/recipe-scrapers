import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { groupLines, requiredText, textLines, texts, type TextGroup } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { normalizeString, stripStepNumber } from '@/utils/parsing'

const INGREDIENT_GROUP = '#tab-ingredients_1 .row-group:has(.ingredient-label)'
const YIELD = /^Yield\s*:\s*/

/** Bakels publishes no Recipe Structured Data. Its recipes are for bakeries. */
export class Bakels extends AbstractScraper {
  static host() {
    return 'bakels.co.uk'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    title: () => requiredText(this.$, 'article.recipes h1', 'title'),
    yields: () => {
      const amount = this.method().find((line) => YIELD.test(line))
      return amount ? parseYields(amount.replace(YIELD, '')) : null
    },
  } satisfies ScraperExtractors

  /** The steps refer to "Group 1" and "Group 2", which mean nothing alone. */
  protected ingredients(): RecipeFields['ingredients'] {
    const groups = this.$(INGREDIENT_GROUP)
      .toArray()
      .map((element) => this.ingredientGroup(element))

    return groupsToIngredients(
      groups.length > 1 ? groups : groups.map((group) => ({ ...group, name: null })),
    )
  }

  protected instructions(): RecipeFields['instructions'] {
    const steps = this.method()
      .filter((line) => !YIELD.test(line))
      .map(stripStepNumber)

    return groupsToInstructions(groupLines(steps, (line) => line.endsWith(':')))
  }

  private method(): string[] {
    return textLines(this.$, '#tab-method_1 .card-body > p, #tab-method_1 li')
  }

  /**
   * A group is a run of cells: a label for each column, then the cells of each
   * ingredient. The first column is the name and the second the weight.
   */
  private ingredientGroup(element: Parameters<typeof this.$>[0]): TextGroup {
    const $group = this.$(element)
    const [name = null] = texts(this.$, $group.find('.group-label'))
    const [, unit = '', ...others] = texts(this.$, $group.find('.ingredient-label'))
    const cells = $group
      .children(':not(:has(.group-label, .ingredient-label))')
      .toArray()
      .map((cell) => normalizeString(this.$(cell).text()))

    const columns = others.length + 2
    const items = cells.flatMap((ingredient, index) =>
      index % columns === 0
        ? [normalizeString(`${cells[index + 1] ?? ''} ${unit.toLowerCase()} ${ingredient}`)]
        : [],
    )

    return { name, items }
  }
}
