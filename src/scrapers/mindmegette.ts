import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { parseYields } from '@/utils/parse-yields'

/** Mindmegette's Recipe JSON-LD has no steps and no yield. */
export class Mindmegette extends AbstractScraper {
  static host() {
    return 'mindmegette.hu'
  }

  protected override readonly extractors = {
    // The JSON-LD adds the time, the price and the author to the tags.
    keywords: () => new Set(texts(this.$, '#tagsList .recipe-tag')),
    title: () => requiredText(this.$, 'h1.title', 'title'),
    yields: () => {
      const [servings] = texts(this.$, '#makingDatas .spritePortion + span')
      return servings ? parseYields(servings) : null
    },
  } satisfies ScraperExtractors

  /** The last step can hold headings that link to other recipes. */
  protected override readonly instructionStructure = {
    item: '#recipePreparation li',
    exclude: 'h2',
  }
}
