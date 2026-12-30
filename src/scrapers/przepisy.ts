import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

/** Przepisy.pl's Recipe JSON-LD has ingredients without their amounts, and no yield. */
export class Przepisy extends AbstractScraper {
  static host() {
    return 'przepisy.pl'
  }

  protected override readonly extractors = {
    // The JSON-LD cuts it off in the middle of a word.
    description: () => requiredText(this.$, 'app-seo-description p', 'description'),
    ingredients: this.ingredients.bind(this),
    siteName: (prevValue) => prevValue || 'Przepisy.pl',
    yields: () => {
      const [servings] = texts(this.$, '.recipe-desc .person-count')
      return servings ? parseYields(servings) : null
    },
  } satisfies ScraperExtractors

  /** The page has a name and then its amount: "ziemniaki 1 kilogram". */
  protected ingredients(): RecipeFields['ingredients'] {
    const items = this.$('.ingredients-list-content-item')
      .toArray()
      .map((element) =>
        texts(this.$, this.$(element).find('.ingredient-name, .quantity')).join(' '),
      )
      .filter(Boolean)

    return groupsToIngredients([{ name: null, items }])
  }
}
