import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { optionalMinutes, requiredText, textGroups, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

const INFO = '.recipe-info'

/** The last list is what else to have at hand: an air fryer. */
const EQUIPMENT = 'Extra benodigdheden'

/** Amazing Oriental publishes no Recipe Structured Data. */
export class AmazingOriental extends AbstractScraper {
  static host() {
    return 'amazingoriental.com'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, `${INFO} .meal-type`)),
    cuisine: () => new Set(texts(this.$, `${INFO} .category`)),
    equipment: () =>
      new Set(this.lists().flatMap(({ name, items }) => (name === EQUIPMENT ? items : []))),
    ingredients: () => groupsToIngredients(this.lists().filter(({ name }) => name !== EQUIPMENT)),
    title: () => requiredText(this.$, `${INFO} h1`, 'title'),
    totalTime: () =>
      optionalMinutes(this.$, `${INFO} .prepare-time dt:contains("Totale tijd") + dd`),
    yields: () => parseYields(requiredText(this.$, `${INFO} .person-amount`, 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.single-recipe-module .main-wrap .text-wrap li',
    exclude: '.number',
  }

  private lists() {
    return textGroups(this.$, { heading: '.ingredients-wrap h5', item: '.ingredients-wrap li' })
  }
}
