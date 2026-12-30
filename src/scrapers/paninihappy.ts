import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

const RECIPE = '.hrecipe'

/** Panini Happy publishes its recipes as hRecipe microformats. */
export class PaniniHappy extends AbstractScraper {
  static host() {
    return 'paninihappy.com'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, '.post-single .post-category a')),
    cookTime: () => optionalMinutes(this.$, `${RECIPE} .cooktime`),
    image: this.image.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: `${RECIPE} .ingredient`,
      }),
    prepTime: () => optionalMinutes(this.$, `${RECIPE} .preptime`),
    siteName: (prevValue) => prevValue || 'Panini Happy',
    title: () => requiredText(this.$, `${RECIPE} .fn`, 'title'),
    totalTime: () => optionalMinutes(this.$, `${RECIPE} .duration`),
    yields: () => parseYields(requiredText(this.$, `${RECIPE} .yield`, 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: `${RECIPE} .instruction`,
  }

  protected image(): RecipeFields['image'] {
    const image = this.$(`${RECIPE} img.photo`).attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return image
  }
}
