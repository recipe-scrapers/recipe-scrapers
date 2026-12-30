import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText } from '@/utils/dom'

/** One numbered step in the microdata `ItemList` of instructions. */
const STEP = '[itemprop="recipeInstructions"] [itemprop="itemListElement"]'

/**
 * Home Chef publishes Recipe microdata whose instructions are an `ItemList`
 * of named steps, and whose author includes a "Chef" label, so those fields
 * are read from the markup instead.
 */
export class HomeChef extends AbstractScraper {
  static host() {
    return 'homechef.com'
  }

  protected override readonly extractors = {
    // Reads the chef's name, skipping the "Chef" label heading above it.
    author: () => requiredText(this.$, '[itemprop="author"] [itemprop="name"] h4', 'author'),
  } satisfies ScraperExtractors

  /** Each numbered step becomes an Instruction Group of its paragraphs. */
  protected override readonly instructionStructure = {
    heading: `${STEP} [itemprop="name"]`,
    item: `${STEP} [itemprop="description"] p`,
  }
}
