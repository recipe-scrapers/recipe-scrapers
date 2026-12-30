import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textGroups, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'

const POST = 'article.post'

/** Cook-Talk publishes its recipes with an old version of Zip Recipes. */
export class CookTalk extends AbstractScraper {
  static host() {
    return 'cook-talk.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, `${POST} a[href*="recipe_author="]`, 'author'),
    category: () => new Set(texts(this.$, `${POST} .meta-category a`)),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    keywords: () => {
      const [author] = texts(this.$, `${POST} a[href*="recipe_author="]`)

      // The author is also one of the tags.
      return new Set(texts(this.$, `${POST} a[rel="tag"]`).filter((tag) => tag !== author))
    },
    siteName: (prevValue) => prevValue || 'Cook-Talk',
  } satisfies ScraperExtractors

  /** A group's name is between dashes: "\u2014 Filling \u2014". */
  protected ingredients(): RecipeFields['ingredients'] {
    const groups = textGroups(this.$, {
      heading: '#zlrecipe-ingredients-list .ingredient-label',
      item: '#zlrecipe-ingredients-list .ingredient',
    })

    return groupsToIngredients(
      groups.map(({ name, items }) => ({
        name: name?.replace(/^[\u2014\s]+|[\u2014\s]+$/g, '') || null,
        items,
      })),
    )
  }

  /** The last step can be the source of the recipe. */
  protected instructions(): RecipeFields['instructions'] {
    const steps = texts(this.$, '#zlrecipe-instructions-list .instruction')

    return groupsToInstructions([
      { name: null, items: steps.filter((step) => !step.startsWith('Источник:')) },
    ])
  }
}
