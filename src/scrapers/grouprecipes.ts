import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

const HEAD = '#head'

/** Group Recipes publishes no Recipe Structured Data and no site name. */
export class GroupRecipes extends AbstractScraper {
  static host() {
    return 'grouprecipes.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, `${HEAD} .from a`, 'author'),
    description: () =>
      // The links "Read more" and "See less" are in the text they open and close.
      requiredText(this.$, `${HEAD} .details > p`, 'description', '#read_more, .close'),
    image: this.image.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: '.recipe .ingredients li',
        exclude: '.to_shopping_list',
      }),
    keywords: () => new Set(texts(this.$, `${HEAD} .tags_text li`)),
    siteName: (prevValue) => prevValue || 'Group Recipes',
    title: () => requiredText(this.$, 'h1.fn', 'title'),
    totalTime: () => {
      const time = this.$(`${HEAD} .cooktime .value-title`).attr('title')
      return time ? parseMinutes(time) : null
    },
    yields: () => parseYields(requiredText(this.$, `${HEAD} .servings`, 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.recipe .instructions li',
  }

  protected image(): RecipeFields['image'] {
    const image = this.$(`${HEAD} .photos img.photo`).attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return image
  }
}
