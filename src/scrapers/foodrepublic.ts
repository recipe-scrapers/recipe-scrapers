import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { parseYields } from '@/utils/parse-yields'

/** The title of another recipe: no sentence punctuation, and "Recipe" at the end. */
const RELATED_RECIPE = /^[^.!?]*\bRecipe$/

/**
 * Food Republic lists links to related recipes as the last steps ("Spring
 * Asparagus Soup Recipe"), in the Structured Data and on the page alike. Only
 * the recipe card states the servings.
 */
export class FoodRepublic extends AbstractScraper {
  static host() {
    return 'foodrepublic.com'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
    yields: this.yields.bind(this),
  } satisfies ScraperExtractors

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    if (!prevValue) throw new ExtractionFailedException('instructions')

    return prevValue.map((group) => ({
      ...group,
      items: group.items.filter((item) => !RELATED_RECIPE.test(item.value)),
    }))
  }

  protected yields(prevValue: RecipeFields['yields'] | undefined): RecipeFields['yields'] {
    if (prevValue) return prevValue

    const [servings] = texts(this.$, '.recipe-card-servings .recipe-card-amount')

    if (!servings) throw new ExtractionFailedException('yields')

    return parseYields(servings)
  }
}
