import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { joinSplitSentences, textLines, texts } from '@/utils/dom'
import { groupsToInstructions } from '@/utils/instructions'
import { normalizeString } from '@/utils/parsing'

const METHOD = '.category-subtitle:has(h2:contains("Preparazione")) + span'

/** Ricetta.it's Recipe JSON-LD joins all steps, and names the company behind the site. */
export class Ricetta extends AbstractScraper {
  static host() {
    return 'ricetta.it'
  }

  protected override readonly extractors = {
    instructions: this.instructions.bind(this),
    siteName: () => 'Ricetta.it',
  } satisfies ScraperExtractors

  /** Lines, then paragraphs. A number in brackets refers to a photo. */
  protected instructions(): RecipeFields['instructions'] {
    const $lines = this.$(METHOD).clone()
    $lines.children('p').remove()

    const steps = [...textLines(this.$, $lines), ...texts(this.$, `${METHOD} > p`)]

    return groupsToInstructions([
      {
        name: null,
        items: joinSplitSentences(
          steps.map((step) => normalizeString(step.replace(/\s*\[\d+\]/g, ''))),
        ),
      },
    ])
  }
}
