import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { recoverIngredientGroups } from '@/utils/ingredients'
import { createInstructionGroup, createInstructionItem } from '@/utils/instructions'

/**
 * 24Kitchen names ingredient groups ("Pizzadeeg", "Topping") in list titles.
 * A recipe with one list titles it with the recipe name, which is not a
 * group. Steps are either separate preparation steps or paragraphs labelled
 * "Stap 1:" (the label is stripped with other Step Labels); the Recipe
 * JSON-LD mixes in section headings and tips.
 */
export class TwentyFourKitchen extends AbstractScraper {
  static host() {
    return '24kitchen.nl'
  }

  protected override readonly extractors = {
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const groups = recoverIngredientGroups(this.$, prevValue, {
      heading: '.ingredient-list-title',
      item: '.recipe-ingredient',
    })

    return groups.length === 1 ? [{ ...groups[0], name: null }] : groups
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const preparationSteps = texts(this.$, '.preparation-step .field--name-field-text').filter(
      (step) => !/^stap:/i.test(step),
    )
    const steps =
      preparationSteps.length > 0 ? preparationSteps : texts(this.$, '.preparation-text p')

    if (steps.length > 0) {
      return [createInstructionGroup(null, steps.map(createInstructionItem))]
    }

    if (prevValue) return prevValue

    throw new ExtractionFailedException('instructions')
  }
}
