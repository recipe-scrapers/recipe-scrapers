import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { readPageInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

const STEP_HEADING = '.mv-create-instructions h4'

/**
 * The Gluten Free Austrian's Structured Data drops what a yield counts, so
 * "Yield: 250 grams" reads as 250 servings, and joins a heading to the step
 * after it ("…Sourdough StarterStart: to a clean…"). The recipe card has both.
 */
export class TheGlutenFreeAustrian extends AbstractScraper {
  static host() {
    return 'theglutenfreeaustrian.com'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
    yields: this.yields.bind(this),
  } satisfies ScraperExtractors

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const headings = texts(this.$, STEP_HEADING)
    const withoutHeading = (value: string) => {
      const heading = headings.find((text) => value.startsWith(text))
      return heading ? value.slice(heading.length).trim() : value
    }

    // Some cards write their steps as paragraphs, which only the Structured Data
    // tells apart from remarks.
    const groups = readPageInstructions(this.$, prevValue, {
      heading: STEP_HEADING,
      item: '.mv-create-instructions li',
    })

    return groups.map((group) => ({
      ...group,
      items: group.items
        .map((item) => ({ ...item, value: withoutHeading(item.value) }))
        .filter((item) => item.value),
    }))
  }

  protected yields(prevValue: RecipeFields['yields'] | undefined): RecipeFields['yields'] {
    const [cardYield] = texts(this.$, '.mv-create-yield')

    if (cardYield) return parseYields(cardYield)
    if (prevValue) return prevValue

    throw new ExtractionFailedException('yields')
  }
}
