import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'

const PARAGRAPH = '.dre-article-body-paragraph'

/** DR publishes no Recipe Structured Data. The recipe is an article in two sections. */
export class DR extends AbstractScraper {
  static host() {
    return 'dr.dk'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '[itemprop="author"] [itemprop="name"]', 'author'),
    description: this.description.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `section:contains("Ingredienser") ${PARAGRAPH}:has(> b)`,
        item: 'section:contains("Ingredienser") .dre-list-item__content',
      }),
    title: () => requiredText(this.$, '.dre-article-title__heading', 'title'),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: `section:contains("Fremgangsmåde") ${PARAGRAPH}`,
  }

  protected description(): RecipeFields['description'] {
    const description = this.$('meta[property="og:description"]').attr('content')

    if (!description) throw new ExtractionFailedException('description')

    return description
  }
}
