import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

const CONTENT = '.post-content'

/** Kelly's Clean Kitchen publishes no Recipe Structured Data. */
export class KellysCleanKitchen extends AbstractScraper {
  static host() {
    return 'kellyscleankitchen.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.fusion-meta-info .fn', 'author'),
    category: () => new Set(texts(this.$, '.fusion-meta-info-wrapper > a')),
    cookTime: () => this.time('COOK TIME:'),
    description: () => requiredText(this.$, `${CONTENT} p`, 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: `${CONTENT} h3:contains("Ingredients") + ul li`,
      }),
    prepTime: () => this.time('PREP TIME:'),
    title: () => requiredText(this.$, 'h1.entry-title', 'title'),
    totalTime: () => this.time('TOTAL TIME:'),
    yields: () => parseYields(requiredText(this.$, this.fact('SERVINGS:'), 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: `${CONTENT} .recipe-text`,
  }

  private fact(label: string): string {
    return `${CONTENT} .fusion-checklist .white-text:contains("${label}")`
  }

  private time(label: string): number | null {
    return optionalMinutes(this.$, this.fact(label))
  }
}
