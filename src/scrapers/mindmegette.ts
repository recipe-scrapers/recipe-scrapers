import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { parseYields } from '@/utils/parse-yields'

/**
 * Mindmegette has two designs. The older one's Recipe JSON-LD has no steps and
 * no yield.
 */
export class Mindmegette extends AbstractScraper {
  static host() {
    return 'mindmegette.hu'
  }

  protected override readonly extractors = {
    // The current JSON-LD has the name of a kind of tag instead: "alkalom" (occasion).
    category: (prevValue) => (this.isCurrent() ? new Set() : (prevValue ?? new Set())),
    // The older JSON-LD adds the time, the price and the author to the tags.
    keywords: (prevValue) => {
      const tags = texts(this.$, '#tagsList .recipe-tag')
      return tags.length > 0 ? new Set(tags) : (prevValue ?? new Set())
    },
    title: () => requiredText(this.$, 'h1:is(.title, .recipe-title)', 'title'),
    yields: (prevValue) => {
      const [servings] = texts(this.$, '#makingDatas .spritePortion + span')
      return prevValue || (servings ? parseYields(servings) : null)
    },
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.ingredients-group',
    item: '.ingredients-meta',
  }

  /** The last step can hold headings that link to other recipes. */
  protected override readonly instructionStructure = {
    item: '#recipePreparation li',
    exclude: 'h2',
  }

  private isCurrent(): boolean {
    return this.$('h1.recipe-title').length > 0
  }
}
