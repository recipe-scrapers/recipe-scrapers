import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { IngredientGroup, RecipeFields } from '@/types/recipe.interface'
import { requiredText, textLines, texts } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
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
    const groups: IngredientGroup[] = [createIngredientGroup(null)]

    for (const line of textLines(this.$, `${INGREDIENTS} p`)) {
      if (names.has(line)) groups.push(createIngredientGroup(line))
      else groups.at(-1)?.items.push(createIngredientItem(line))
    }

    const filled = groups.filter(({ items }) => items.length > 0)
    if (filled.length === 0) throw new NoIngredientsFoundException()

    return filled
  }
}
