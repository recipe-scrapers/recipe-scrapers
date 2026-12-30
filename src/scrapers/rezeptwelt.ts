import type { ScraperExtractors } from '@/abstract-scraper'
import { TRAILING_COLON } from '@/languages/writing-systems'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import {
  createInstructionGroup,
  createInstructionItem,
  readPageInstructions,
} from '@/utils/instructions'

import { ThermomixCommunity } from './thermomixcommunity'

/**
 * Rezeptwelt publishes no site name. Its members write the whole method as one
 * step, with a paragraph for each numbered step and each heading ("Dressing:").
 */
export class Rezeptwelt extends ThermomixCommunity {
  static host() {
    return 'rezeptwelt.de'
  }

  protected override readonly extractors: ScraperExtractors = {
    author: this.author.bind(this),
    instructions: this.instructions.bind(this),
    siteName: (prevValue) => prevValue || 'Rezeptwelt',
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    // A paragraph is a heading when all of its text is bold.
    const headings = new Set(texts(this.$, '#preparationSteps p > strong:only-child'))
    const [steps, ...rest] = readPageInstructions(this.$, prevValue, {
      item: '#preparationSteps li p',
    })

    if (!steps) return rest

    const groups = [createInstructionGroup(null, [])]

    for (const { value } of steps.items) {
      if (headings.has(value))
        groups.push(createInstructionGroup(value.replace(TRAILING_COLON, ''), []))
      else groups.at(-1)?.items.push(createInstructionItem(value.replace(/^\d+\.\s*/, '')))
    }

    return groups.filter((group) => group.items.length > 0)
  }
}
