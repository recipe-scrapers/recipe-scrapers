import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

/** The box with the title, introduction, servings and time. */
const SUMMARY = '.main-description'

/**
 * Donal Skehan's site publishes no Recipe Structured Data. It presents itself
 * as "his collection of over 250 simple home cooked recipes", so he is the
 * author; the page metadata names the web editor who posted the recipe.
 */
export class DonalSkehan extends AbstractScraper {
  static host() {
    return 'donalskehan.com'
  }

  protected override readonly extractors = {
    author: () => 'Donal Skehan',
    category: () => new Set(texts(this.$, `${SUMMARY} .catColour`)),
    description: () => requiredText(this.$, `${SUMMARY} .dk-content`, 'description'),
    equipment: () => new Set(texts(this.$, '.recipe.steps .need p')),
    image: this.image.bind(this),
    // The page also has a `#us` tab, which some recipes leave empty.
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '#metric p:has(> strong)',
        item: '#metric p:not(:has(> strong))',
      }),
    keywords: () => new Set(texts(this.$, '.recipe.steps #tag a')),
    title: () => requiredText(this.$, `${SUMMARY} h1`, 'title'),
    totalTime: this.totalTime.bind(this),
    yields: () => parseYields(requiredText(this.$, `${SUMMARY} li:contains("Serves")`, 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.recipe.steps .numbers li',
    exclude: 'span:first-child',
  }

  protected image(prevValue: RecipeFields['image'] | undefined): RecipeFields['image'] {
    const image = prevValue || this.$('.recipe img[src*="/wp-content/uploads/"]').attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return image
  }

  protected totalTime(): RecipeFields['totalTime'] {
    const [time] = texts(this.$, `${SUMMARY} .dk-recipe-icons-section li:not(:contains("Serves"))`)

    return time ? parseMinutes(time) : null
  }
}
