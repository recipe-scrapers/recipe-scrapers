import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

/** ALDI Australia publishes no Recipe Structured Data and no site name. */
export class AldiAustralia extends AbstractScraper {
  static host() {
    return 'aldi.com.au'
  }

  protected override readonly extractors = {
    cookTime: () => this.time('Cook Time'),
    image: this.image.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: '#sidebar h2:contains("Ingredients") ~ ul li',
      }),
    prepTime: () => this.time('Prep Time'),
    siteName: (prevValue) => prevValue || 'ALDI Australia',
    title: () => requiredText(this.$, '#main-content h1', 'title'),
    yields: () => parseYields(requiredText(this.$, '#sidebar p:contains("Makes")', 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '#main-content ol li',
  }

  protected image(prevValue: RecipeFields['image'] | undefined): RecipeFields['image'] {
    const image = prevValue || this.$('#main-content img').attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return image
  }

  private time(label: string): number | null {
    const [time] = texts(this.$, `#sidebar p:contains("${label}")`)

    return time ? parseMinutes(time.replace(`${label}:`, '')) : null
  }
}
