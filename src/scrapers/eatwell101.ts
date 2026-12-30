import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { readPageInstructions } from '@/utils/instructions'

const CONTENT = '.entry-content'

/** Eatwell101's Recipe JSON-LD has no steps, and its ingredients are one text. */
export class Eatwell101 extends AbstractScraper {
  static host() {
    return 'eatwell101.com'
  }

  protected override readonly extractors = {
    description: (prevValue) => prevValue || (texts(this.$, '.saveurteaser')[0] ?? null),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: `${CONTENT} h2:contains("Ingredients") + ul li`,
      }),
    // Each step starts with its number in bold, which other paragraphs don't have.
    instructions: (prevValue) =>
      readPageInstructions(this.$, prevValue, {
        item: `${CONTENT} h2:contains("Directions") ~ p:has(> strong:first-child:contains("."))`,
      }).map((group) => ({
        ...group,
        items: group.items.map((step) => ({
          ...step,
          value: step.value.replace(/^\d+\.\s*/, ''),
        })),
      })),
  } satisfies ScraperExtractors
}
