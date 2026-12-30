import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { TRAILING_COLON } from '@/languages/writing-systems'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
import { createInstructionGroup, createInstructionItem } from '@/utils/instructions'
import { normalizeString } from '@/utils/parsing'
import { createRating, parseAverage, parseCount } from '@/utils/ratings'

export class Maangchi extends AbstractScraper {
  static host() {
    return 'maangchi.com'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    rating: this.rating.bind(this),
    yields: this.yields.bind(this),
  } satisfies ScraperExtractors

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const groups = this.recipeSectionGroups('Ingredients', 'Directions').map(({ name, items }) =>
      createIngredientGroup(name, items.map(createIngredientItem)),
    )

    return groups.length > 0 ? groups : (prevValue ?? [])
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const groups = this.recipeSectionGroups('Directions').map(({ name, items }) =>
      createInstructionGroup(name, items.map(createInstructionItem)),
    )

    return groups.length > 0 ? groups : (prevValue ?? [])
  }

  /**
   * The average and vote count of the page's rating widget, when it shows one.
   * Either one the widget leaves out comes from the Structured Data.
   */
  protected rating(prevValue: RecipeFields['rating'] | undefined): RecipeFields['rating'] {
    const value = parseAverage(this.$('.js-rmp-avg-rating').first().text())
    const count = parseCount(this.$('.js-rmp-vote-count').first().text())

    if (Number.isNaN(value)) return prevValue ?? null

    return createRating(value, Number.isNaN(count) ? (prevValue?.count ?? null) : count)
  }

  protected yields(prevValue: RecipeFields['yields'] | undefined): RecipeFields['yields'] {
    const text = normalizeString(this.recipeHeading('Ingredients').next('p').text())
    const values = Array.from(text.matchAll(/\d+(?:\.\d+)?/g))
    const amount = values.at(-1)?.[0]

    return amount ? `${amount} serving${amount === '1' ? '' : 's'}` : (prevValue ?? '')
  }

  private recipeHeading(label: string) {
    return this.$('.entry h2')
      .filter((_, element) => normalizeString(this.$(element).text()) === label)
      .first()
  }

  private recipeSectionGroups(
    startLabel: string,
    endLabel?: string,
  ): Array<{ name: string | null; items: string[] }> {
    const start = this.recipeHeading(startLabel)
    const end = endLabel ? this.recipeHeading(endLabel) : this.$('.entry .print-recipe').first()

    if (start.length === 0 || end.length === 0) return []

    const groups: Array<{ name: string | null; items: string[] }> = []
    let name: string | null = null
    let items: string[] = []

    for (const element of start.nextUntil(end).filter('h3, ul, ol').toArray()) {
      if (this.$(element).is('h3')) {
        if (items.length > 0) groups.push({ name, items })
        name = normalizeString(this.$(element).text()).replace(TRAILING_COLON, '') || null
        items = []
        continue
      }

      items.push(...texts(this.$, this.$(element).find('li')))
    }

    if (items.length > 0) groups.push({ name, items })
    return groups
  }
}
