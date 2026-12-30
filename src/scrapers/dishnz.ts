import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { groupLines, requiredText, textLines, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

const INGREDIENTS = '.ingredients-block__list'

/**
 * Dish has the property names of microdata without the item they belong to.
 * The ingredients are lines of one text, with their group names in bold.
 */
export class DishNZ extends AbstractScraper {
  static host() {
    return 'dish.co.nz'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.credit [itemprop="author"] [itemprop="name"]', 'author'),
    description: () => requiredText(this.$, '.description__intro', 'description'),
    image: this.image.bind(this),
    ingredients: this.ingredients.bind(this),
    title: () => requiredText(this.$, 'h1[itemprop="name"]', 'title'),
    yields: () => parseYields(requiredText(this.$, '.serve', 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '[itemprop="recipeInstructions"] p',
  }

  protected image(): RecipeFields['image'] {
    const image = this.$('.article-header__image img[itemprop="image"]').attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return new URL(image, 'https://dish.co.nz').href
  }

  protected ingredients(): RecipeFields['ingredients'] {
    const names = new Set(texts(this.$, `${INGREDIENTS} strong`))
    const lines = textLines(this.$, `${INGREDIENTS} p`)

    return groupsToIngredients(groupLines(lines, (line) => names.has(line)))
  }
}
