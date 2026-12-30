import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { createRating, parseAverage, parseCount } from '@/utils/ratings'

const DETAIL = '.Hero-detailsItemContent'

/** The page has the recipe a second time, to read while cooking. */
const RECIPE = '.Recipe'

/** Festligare's microdata has no ingredients and steps that can be read, and no yield. */
export class Festligare extends AbstractScraper {
  static host() {
    return 'festligare.se'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, '.ArticleContent-categoryItem')),
    description: () => requiredText(this.$, '.Hero-introduction', 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        scope: RECIPE,
        heading: '.Recipe-ingredientsContent h4',
        item: '.Recipe-ingredientsContent li',
      }),
    // The microdata calls the time for all of the cooking the prep time.
    prepTime: () => null,
    rating: this.rating.bind(this),
    title: () => requiredText(this.$, 'h1.Hero-headline', 'title'),
    totalTime: () => optionalMinutes(this.$, this.detail('Tillagningstid')),
    yields: () => parseYields(requiredText(this.$, this.detail('Antal'), 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    scope: RECIPE,
    heading: '.Recipe-cookingContent h4',
    item: '.Recipe-cookingContent li',
  }

  protected rating(): RecipeFields['rating'] {
    const $rating = this.$('[itemprop="aggregateRating"]')

    return createRating(
      parseAverage($rating.find('[itemprop="ratingValue"]').attr('content') ?? ''),
      parseCount($rating.find('[itemprop="reviewCount"]').attr('content') ?? ''),
    )
  }

  /** Selector for the value under a label at the top of the page. */
  private detail(label: string): string {
    return `${DETAIL} .Hero-detailsItemTitle:contains("${label}") + .Hero-detailsItemValue`
  }
}
