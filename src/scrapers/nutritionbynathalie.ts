import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { groupLines, requiredText, texts, type TextGroup } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { stripLeadingBullet } from '@/utils/parsing'

const POST = '[data-hook="post"]'
const HEADING = /^(?:Ingredients|Directions|Instructions):?$/

/**
 * Nutrition by Nathalie publishes no Recipe Structured Data. A recipe is the
 * text of a post made with Wix, whose class names change from build to build.
 */
export class NutritionByNathalie extends AbstractScraper {
  static host() {
    return 'nutritionbynathalie.com'
  }

  protected override readonly extractors = {
    ingredients: () => groupsToIngredients(this.part('Ingredients')),
    instructions: () => groupsToInstructions(this.part('Directions', 'Instructions')),
    title: () => requiredText(this.$, `${POST} h1`, 'title'),
  } satisfies ScraperExtractors

  private part(...headings: string[]): TextGroup[] {
    const lines = texts(this.$, `${POST} :is(p, li)[id^="viewer-"]`)

    return groupLines(lines, (line) => HEADING.test(line))
      .filter(({ name }) => name && headings.includes(name))
      .map(({ items }) => ({ name: null, items: items.map(stripLeadingBullet) }))
  }
}
