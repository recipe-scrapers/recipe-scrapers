import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { InstructionGroup, RecipeFields } from '@/types/recipe.interface'
import { createInstructionGroup, createInstructionItem } from '@/utils/instructions'
import { normalizeString } from '@/utils/parsing'

/** A step's text inside a numbered instruction. */
const STEP = '[data-testid="recipe-instruction"] .MuiTypography-bodyLarge'

/**
 * Dagelijkse kost's Recipe JSON-LD holds only part of the method. The page
 * lists every step under section headings ("De bouillon"), and renders the
 * whole method twice for different layouts, so only the first is read.
 */
export class DagelijkseKost extends AbstractScraper {
  static host() {
    return 'dagelijksekost.vrt.be'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const $method = this.$('[data-testid="instructions-web"]').first()
    const groups: InstructionGroup[] = []
    let current = createInstructionGroup(null)

    for (const element of $method.find(`h3, ${STEP}`).toArray()) {
      const $element = this.$(element)
      const text = normalizeString($element.text())

      if ($element.is('h3')) {
        if (current.items.length > 0) groups.push(current)
        current = createInstructionGroup(text || null)
      } else if (text) {
        current.items.push(createInstructionItem(text))
      }
    }

    if (current.items.length > 0) groups.push(current)
    if (groups.length > 0) return groups
    if (prevValue) return prevValue

    throw new ExtractionFailedException('instructions')
  }
}
