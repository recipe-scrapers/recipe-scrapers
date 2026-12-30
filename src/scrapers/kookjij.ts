import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'

/** KookJij's microdata names its ingredients in a way that is no longer read. */
export class KookJij extends AbstractScraper {
  static host() {
    return 'kookjij.nl'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, '.Recipe .categories a')),
    // The microdata gives every recipe the cuisine "Nederland", and links the real one.
    cuisine: () => new Set(texts(this.$, '.Recipe a[itemprop="recipeCuisine"]')),
    description: () => requiredText(this.$, '.Recipe .description', 'description'),
    equipment: () => new Set(texts(this.$, '.Recipe .recipe-accessoires label')),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: '.Recipe [itemprop="ingredients"]',
      }),
    siteName: (prevValue) => prevValue || 'KookJij',
    title: () => requiredText(this.$, '.Recipe h1', 'title'),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.Recipe [itemprop="recipeInstructions"] li',
  }
}
