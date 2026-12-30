import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { splitInstructions, stringsToInstructions } from '@/utils/instructions'

/**
 * CDKitchen marks up ingredient group headings ("Seasoning") as ingredients,
 * underlined on the page, and separates steps with blank lines made of `<br>`.
 */
export class CDKitchen extends AbstractScraper {
  static host() {
    return 'cdkitchen.com'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '[itemprop="recipeIngredient"]:has(.uline)',
    item: '[itemprop="recipeIngredient"]:not(:has(.uline))',
    headingsInSource: true,
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const $directions = this.$('[itemprop="recipeInstructions"]').first().clone()
    $directions.find('br').replaceWith('\n')
    const steps = splitInstructions($directions.text())

    if (steps.length > 0) return stringsToInstructions(steps)
    if (prevValue) return prevValue

    throw new ExtractionFailedException('instructions')
  }
}
