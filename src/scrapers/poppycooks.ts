import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

/**
 * Poppy Cooks publishes no Recipe Structured Data. The page metadata names the
 * web editor who posted the recipe, while the recipe card has "By Poppy Cooks".
 */
export class PoppyCooks extends AbstractScraper {
  static host() {
    return 'poppycooks.com'
  }

  protected override readonly extractors = {
    author: () =>
      requiredText(this.$, '.kw-recipe-header p:contains("By ")', 'author').replace(/^By /, ''),
    cookTime: () => this.time('cook'),
    image: this.image.bind(this),
    // The same list has the imperial amounts, hidden until the reader asks.
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.kw-recipe-ingredients .ingredients-list-wrap h4',
        item: '.kw-recipe-ingredients li.metric',
      }),
    prepTime: () => this.time('prep'),
    title: () => requiredText(this.$, '.kw-recipe-name', 'title'),
    totalTime: () => this.time('total'),
    yields: () => parseYields(requiredText(this.$, '.kw-recipe-servings', 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.kw-recipe-instructions .method li',
  }

  protected image(prevValue: RecipeFields['image'] | undefined): RecipeFields['image'] {
    const image = prevValue || this.$('article img[itemprop="image"]').attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return image
  }

  private time(name: 'cook' | 'prep' | 'total'): number | null {
    const [time] = texts(this.$, `.kw-recipe-${name}-time`, 'strong')

    return time ? parseMinutes(time) : null
  }
}
