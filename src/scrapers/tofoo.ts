import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

const HERO = '.hero__content'

/** Tofoo publishes no Recipe Structured Data. */
export class Tofoo extends AbstractScraper {
  static host() {
    return 'tofoo.co.uk'
  }

  protected override readonly extractors = {
    cookTime: () => optionalMinutes(this.$, this.stat('Cooking:'), 'strong'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.recipe_details__ingredient h5',
        item: '.recipe_details__ingredient li',
      }),
    keywords: () => new Set(texts(this.$, `${HERO} .hero__cats li`)),
    prepTime: () => optionalMinutes(this.$, this.stat('Prep:'), 'strong'),
    title: () => requiredText(this.$, `${HERO} h1`, 'title'),
    yields: () => parseYields(requiredText(this.$, this.stat('Serves:'), 'yields', 'strong')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.recipe_details__steps li',
  }

  private stat(label: string): string {
    return `${HERO} .hero__stats li:contains("${label}")`
  }
}
