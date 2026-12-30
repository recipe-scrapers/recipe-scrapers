import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'

/**
 * The Times of India's Recipe JSON-LD garbles ingredients: "1 Numbers avocados
 * mashed" and " As required salt" for "1 mashed avocados" and "salt as
 * required". Its Organization entity calls the site "Times Food".
 */
export class TimesOfIndia extends AbstractScraper {
  static host() {
    return 'recipes.timesofindia.com'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
    siteName: (prevValue) => prevValue || 'Times Food',
  } satisfies ScraperExtractors

  /**
   * Each group is in two columns, one list with the odd ingredients and one
   * with the even ones. The checkbox of each has its place in the group.
   */
  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const groups: { name: string | null; items: { place: number; text: string }[] }[] = [
      { name: null, items: [] },
    ]

    for (const element of this.$('#ingredata').find('.specialingrs, li').toArray()) {
      const $element = this.$(element)
      const [text] = texts(this.$, $element)

      if (!text) continue
      if ($element.is('li')) {
        groups.at(-1)?.items.push({ place: Number($element.find('input').attr('id')), text })
      } else {
        groups.push({ name: text, items: [] })
      }
    }

    const filled = groups.filter((group) => group.items.length > 0)

    if (filled.length > 0) {
      return filled.map(({ name, items }) =>
        createIngredientGroup(
          name,
          items
            .toSorted((one, other) => one.place - other.place)
            .map(({ text }) => createIngredientItem(text)),
        ),
      )
    }

    if (prevValue) return prevValue

    throw new NoIngredientsFoundException()
  }
}
