import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { createInstructionGroup } from '@/utils/instructions'

/**
 * Section names Arla's Recipe JSON-LD gives every recipe ("First
 * instruction", "Next instruction", "Last instruction"): placeholders, not
 * groups.
 */
const PLACEHOLDER_SECTIONS = new Set([
  'Första instruktionen',
  'Nästa instruktion',
  'Sista instruktionen',
])

/**
 * Arla names ingredient groups ("Dressing:") in an `h5` above each table of
 * ingredients. Its Recipe JSON-LD splits the steps into placeholder sections,
 * which are joined into one list.
 */
export class Arla extends AbstractScraper {
  static host() {
    return 'arla.se'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.c-recipe__ingredients-group h5',
    item: '.c-recipe__ingredients-group tr',
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    if (!prevValue) {
      throw new ExtractionFailedException('instructions')
    }

    if (!prevValue.every((group) => group.name === null || PLACEHOLDER_SECTIONS.has(group.name))) {
      return prevValue
    }

    return [
      createInstructionGroup(
        null,
        prevValue.flatMap((group) => group.items),
      ),
    ]
  }
}
