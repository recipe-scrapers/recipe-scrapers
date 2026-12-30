import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { groupLines, requiredText, textLines, texts, type TextGroup } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { normalizeString } from '@/utils/parsing'

const HEADING = /^(?:Zutaten|Zubereitung):?$/

/** Kochbucher publishes no Recipe Structured Data. A recipe is lines of text. */
export class Kochbucher extends AbstractScraper {
  static host() {
    return 'kochbucher.com'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, '#post-header .post-head-cat')),
    ingredients: () => groupsToIngredients(this.part('Zutaten')),
    instructions: () => groupsToInstructions(this.part('Zubereitung')),
    siteName: (prevValue) => prevValue || 'Kochbucher',
    title: () => requiredText(this.$, 'h1.post-title', 'title'),
  } satisfies ScraperExtractors

  /** The lines under a heading, without the dash before a step. */
  private part(heading: string): TextGroup[] {
    const lines = textLines(this.$, '#content-main > p')

    return groupLines(lines, (line) => HEADING.test(line))
      .filter(({ name }) => name === heading)
      .map(({ items }) => ({
        name: null,
        items: items.map((item) => normalizeString(item.replace(/^\u2013\s*/, ''))),
      }))
  }
}
