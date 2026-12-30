import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { normalizeString } from '@/utils/parsing'

const INGREDIENT = '.desktop-ingredients-wrapper .ingredients-tab-content > div'

/**
 * A Little Bit Yummy's Recipe JSON-LD has no ingredients and no steps, and
 * writes the minutes of its times as hours: "PT30H" for a soup.
 */
export class ALittleBitYummy extends AbstractScraper {
  static host() {
    return 'alittlebityummy.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, 'span:contains("BY") > a.highlight', 'author'),
    cookTime: () => null,
    ingredients: this.ingredients.bind(this),
    prepTime: () => null,
    totalTime: () => null,
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '#method li',
  }

  /** The page shows an amount without its unit, which a script adds. */
  protected ingredients(): RecipeFields['ingredients'] {
    const items = this.$(INGREDIENT)
      .toArray()
      .map((element) => {
        const $amount = this.$(element).find('.ingredient-unit-display')
        const amount = $amount.attr('data-primary-amount') ?? ''
        const unit = $amount.attr('data-primary-unit') ?? ''
        const [name = ''] = texts(this.$, this.$(element).find('.ingredient-name-display'))

        // "1 Season with" stands for "Season with". A "*" refers to a note.
        return normalizeString(
          `${unit === 'Season with' ? '' : amount} ${unit} ${name.replace(/\*$/, '')}`,
        )
      })
      .filter(Boolean)

    return groupsToIngredients([{ name: null, items }])
  }
}
