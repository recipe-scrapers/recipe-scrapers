import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { textGroups } from '@/utils/dom'
import { createInstructionGroup, createInstructionItem } from '@/utils/instructions'

/** The headings above steps: "Bereiden" and "Voorbereiden". Others are for tips and tools. */
const METHOD_HEADING = /^(?:voor)?bereid/i

/**
 * okoko recepten's Recipe JSON-LD joins the whole method into one string. On
 * the page it is paragraphs after the ingredient lists, under a "Bereiden"
 * heading and sometimes a "Voorbereiden" one before it.
 */
export class OkokoRecepten extends AbstractScraper {
  static host() {
    return 'okokorecepten.nl'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.list-ingredienten .tussenkop',
    item: '.list-ingredienten li:not(.tussenkop)',
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const groups = textGroups(this.$, {
      heading: '.list-ingredienten ~ h2',
      item: '.list-ingredienten ~ p',
    }).filter(({ name }) => name && METHOD_HEADING.test(name))

    if (groups.length > 0) {
      return groups.map(({ name, items }) =>
        // On its own, "Bereiden" only says that these are the steps.
        createInstructionGroup(groups.length > 1 ? name : null, items.map(createInstructionItem)),
      )
    }

    if (prevValue) return prevValue

    throw new ExtractionFailedException('instructions')
  }
}
