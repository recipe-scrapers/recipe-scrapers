import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

/** The first recipe card. The ones after it are parts of the dish, such as its sauce. */
const CARD = '.ccm-wrapper:first'

/**
 * A page of Ethan Chlebowski's has a Recipe entity for the dish and for each
 * part of it, so the merged Structured Data describes more than one recipe.
 */
export class EthanChlebowski extends AbstractScraper {
  static host() {
    return 'ethanchlebowski.com'
  }

  protected override readonly extractors = {
    description: (prevValue) =>
      prevValue || this.$('meta[property="og:description"]').attr('content') || null,
    cookTime: () => this.time('Cook time'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        scope: '.ccm-section-ingredients',
        heading: '.ccm-section-title:not(:contains("Ingredients"))',
        item: '.ccm-section-items li',
      }),
    prepTime: () => this.time('Prep time'),
    title: () => requiredText(this.$, `${CARD} .ccm-name`, 'title'),
    totalTime: () => this.time('Total time'),
    yields: () => {
      const [yields] = texts(this.$, `${CARD} .ccm-yield`, 'strong')
      return yields ? parseYields(yields) : null
    },
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    scope: '.ccm-section-instructions',
    item: '.ccm-section-items li',
  }

  private time(label: string): number | null {
    const [time] = texts(this.$, `${CARD} .ccm-time > :contains("${label}")`, 'strong')

    return time ? parseMinutes(time) : null
  }
}
