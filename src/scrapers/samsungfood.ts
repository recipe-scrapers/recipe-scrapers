import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { stripLeadingBullet } from '@/utils/parsing'

/** The number some members type before a step: "2. Add in 1 cup of…". */
const STEP_NUMBER = /^\d+\.\s+/

/**
 * Samsung Food's recipes are pasted in by its members, some of whom type
 * their own bullets and step numbers.
 */
export class SamsungFood extends AbstractScraper {
  static host() {
    return 'app.samsungfood.com'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    if (!prevValue) throw new NoIngredientsFoundException()

    return prevValue.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, value: stripLeadingBullet(item.value) })),
    }))
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    if (!prevValue) throw new ExtractionFailedException('instructions')

    return prevValue.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, value: item.value.replace(STEP_NUMBER, '') })),
    }))
  }
}
