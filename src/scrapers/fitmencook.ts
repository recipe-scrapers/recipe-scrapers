import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

/** Fit Men Cook's Recipe JSON-LD has no ingredients, times or servings. */
export class FitMenCook extends AbstractScraper {
  static host() {
    return 'fitmencook.com'
  }

  protected override readonly extractors = {
    cookTime: (prevValue) => prevValue ?? this.time('cook'),
    ingredients: this.ingredients.bind(this),
    prepTime: (prevValue) => prevValue ?? this.time('prep'),
    totalTime: (prevValue) => prevValue ?? this.time('total'),
    yields: (prevValue) =>
      prevValue ||
      parseYields(
        requiredText(this.$, 'h4:contains("Ingredients for")', 'yields').replace(
          'Ingredients for ',
          '',
        ),
      ),
  } satisfies ScraperExtractors

  /**
   * A group is a list inside the main one, and the main list goes on after it.
   * The ungrouped ingredients come first, so that none joins the group above it.
   */
  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const $items = this.$('.fmc_ingredients > ul > li')
    const $groups = $items.filter(':has(ul)')
    const groups = [
      createIngredientGroup(null, texts(this.$, $items.not($groups)).map(createIngredientItem)),
      ...$groups.toArray().map((group) => {
        const $group = this.$(group)
        const [name = null] = texts(this.$, $group.children('strong'))
        return createIngredientGroup(
          name,
          texts(this.$, $group.find('li')).map(createIngredientItem),
        )
      }),
    ].filter((group) => group.items.length > 0)

    if (groups.length > 0) return groups
    if (prevValue) return prevValue

    throw new NoIngredientsFoundException()
  }

  private time(name: 'cook' | 'prep' | 'total'): number | null {
    const [time] = texts(this.$, `.fmc_${name} .fmc_amount`)

    return time ? parseMinutes(time) : null
  }
}
