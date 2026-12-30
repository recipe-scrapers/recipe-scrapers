import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { NoIngredientsFoundException } from '@/exceptions'
import type { IngredientGroup, RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
import { parseMinutes } from '@/utils/parsing'

const INGREDIENT = '.bb-ingredients-calculator__ingredient'

/**
 * Kikkoman's Recipe JSON-LD lists ingredients without their amounts, has no
 * preparation or cooking time, and has HTML tags in its steps.
 */
export class Kikkoman extends AbstractScraper {
  static host() {
    return 'kikkoman.eu'
  }

  protected override readonly extractors = {
    cookTime: (prevValue) => prevValue ?? this.time('cooking time'),
    ingredients: this.ingredients.bind(this),
    // A recipe without a calorie count still publishes the unit: " calories".
    nutrients: (prevValue) =>
      new Map([...(prevValue ?? [])].filter(([, amount]) => /\d/.test(amount))),
    prepTime: (prevValue) => prevValue ?? this.time('preparation time'),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.bb-recipe-detail__preparation__step__description',
  }

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const groups: IngredientGroup[] = [createIngredientGroup(null)]

    for (const element of this.$(`${INGREDIENT}__subtitle, ${INGREDIENT}`).toArray()) {
      const $element = this.$(element)

      if ($element.is(INGREDIENT)) {
        // Nothing separates the two parts: "80 ml" and "Kikkoman Soy Sauce".
        // The list can end with an empty ingredient.
        const value = texts(this.$, $element.children()).join(' ')
        if (value) groups.at(-1)?.items.push(createIngredientItem(value))
      } else {
        const [name = null] = texts(this.$, $element)
        groups.push(createIngredientGroup(name?.replace(/:$/, '') ?? null))
      }
    }

    const filled = groups.filter((group) => group.items.length > 0)
    if (filled.length > 0) return filled
    if (prevValue) return prevValue

    throw new NoIngredientsFoundException()
  }

  private time(label: string): number | null {
    const [time] = texts(
      this.$,
      `.bb-recipe-detail__preparation-time__detailed-item:contains("${label}") .bb-recipe-detail__preparation-time__detailed-item--value`,
    )

    return time ? parseMinutes(time) : null
  }
}
