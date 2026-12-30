import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

const RECIPE = '#printThisDiv'

/**
 * Sam The Cooking Guy's Recipe JSON-LD has the title and image, and the same
 * keywords for every recipe ("Guy, Lobster, Tacos"). The rest is on the page.
 */
export class TheCookingGuy extends AbstractScraper {
  static host() {
    return 'thecookingguy.com'
  }

  protected override readonly extractors = {
    description: (prevValue) => prevValue || (texts(this.$, `${RECIPE} .richintro`)[0] ?? null),
    ingredients: this.ingredients.bind(this),
    keywords: () => new Set<string>(),
    siteName: (prevValue) => prevValue || 'Sam The Cooking Guy',
    yields: (prevValue) => {
      const [yields] = texts(this.$, `${RECIPE} .text-block-7`)
      return prevValue || (yields ? parseYields(yields) : null)
    },
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: `${RECIPE} .card.directions li`,
  }

  /**
   * A heading names only the list right after it: the lamb is not part of the
   * "Rub" in the list above it. Ungrouped ingredients come first, so that none
   * joins the group above it.
   */
  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const groups = this.$(`${RECIPE} .card.ingredients ul`)
      .toArray()
      .map((list) => {
        const $list = this.$(list)
        const [name = null] = texts(this.$, $list.prev('p:has(strong)'))

        return createIngredientGroup(
          name?.replace(/:$/, '') ?? null,
          texts(this.$, $list.children('li')).map(createIngredientItem),
        )
      })
    const ungrouped = groups.filter(({ name }) => !name).flatMap(({ items }) => items)
    const all = [createIngredientGroup(null, ungrouped), ...groups.filter(({ name }) => name)]
    const filled = all.filter(({ items }) => items.length > 0)

    if (filled.length > 0) return filled
    if (prevValue) return prevValue

    throw new NoIngredientsFoundException()
  }
}
