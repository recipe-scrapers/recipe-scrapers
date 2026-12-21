import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { createInstructionItem } from '@/utils/instructions'

/**
 * A sentence end followed by the next sentence's capital, with or without a
 * space: "200 graden.Verhit", "knapperig. Voeg".
 */
const SENTENCE_BREAK = /(?<=[.)])\s*(?=[A-Z])/

/**
 * Smulweb's Recipe JSON-LD publishes the method as a few long strings whose
 * line breaks were dropped ("Verwarm de oven voor op 200 graden.Verhit de
 * olie"). Each sentence becomes a step.
 */
export class Smulweb extends AbstractScraper {
  static host() {
    return 'smulweb.nl'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    if (!prevValue) {
      throw new ExtractionFailedException('instructions')
    }

    return prevValue.map((group) => ({
      ...group,
      items: group.items.flatMap((item) =>
        item.value
          .split(SENTENCE_BREAK)
          .map((sentence) => sentence.trim())
          .filter(Boolean)
          .map(createInstructionItem),
      ),
    }))
  }
}
