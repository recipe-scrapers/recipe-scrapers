import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { groupLines, requiredText, texts, type TextGroup } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { stripStepNumber } from '@/utils/parsing'

const CONTENT = '.entry-content'
const HEADING = /^(?:Ingredients|Instructions):?$/

/** Farmhouse Delivery publishes no Recipe Structured Data. A recipe is the text of a post. */
export class FarmhouseDelivery extends AbstractScraper {
  static host() {
    return 'recipes.farmhousedelivery.com'
  }

  protected override readonly extractors = {
    description: () => requiredText(this.$, `${CONTENT} > p`, 'description'),
    ingredients: () => groupsToIngredients(this.part('Ingredients')),
    instructions: () => groupsToInstructions(this.part('Instructions')),
    title: () => requiredText(this.$, 'h1.entry-title', 'title'),
  } satisfies ScraperExtractors

  /** The lines under a heading, without one that credits the cook: "\u2013 For more \u2026". */
  private part(heading: string): TextGroup[] {
    const lines = texts(this.$, `${CONTENT} > p, ${CONTENT} li`)

    return groupLines(lines, (line) => HEADING.test(line))
      .filter(({ name }) => name === heading)
      .map(({ items }) => ({
        name: null,
        items: items.filter((item) => !item.startsWith('\u2013')).map(stripStepNumber),
      }))
  }
}
