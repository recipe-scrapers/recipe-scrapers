import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseMinutes } from '@/utils/parsing'

const INGREDIENT = '[itemprop="recipeIngredient"] li'

/** The names its nutrition facts have instead of the Schema.org ones. */
const NUTRIENT_NAMES: Readonly<Record<string, string>> = {
  carbohydrates: 'carbohydrateContent',
  protein: 'proteinContent',
}

/**
 * USA Pears' microdata puts `recipeIngredient` on the list, not on each
 * ingredient, and has the label in each nutrient ("Calories: 230").
 */
export class USAPears extends AbstractScraper {
  static host() {
    return 'usapears.org'
  }

  protected override readonly extractors = {
    cookTime: (prevValue) => prevValue ?? this.time('Cook Time'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${INGREDIENT}:has(> strong)`,
        item: `${INGREDIENT}:not(:has(> strong))`,
      }),
    nutrients: this.nutrients.bind(this),
    prepTime: (prevValue) => prevValue ?? this.time('Prep Time'),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    // The last paragraph can be credits: "Photography: George Barberis".
    item: '.directions p:not(:contains("Photography:"))',
  }

  protected nutrients(): RecipeFields['nutrients'] {
    const nutrients = new Map<string, string>()

    for (const element of this.$('[itemprop="nutrition"] [itemprop]').toArray()) {
      const name = this.$(element).attr('itemprop')
      const [amount] = texts(this.$, this.$(element), 'strong')

      if (name && amount) nutrients.set(NUTRIENT_NAMES[name] ?? name, amount)
    }

    return nutrients
  }

  /** The page writes minutes as a bare number, and hours as "10hr". */
  private time(label: string): number | null {
    const [time] = texts(this.$, `.recipe-value-container:contains("${label}") .recipe-value-data`)

    if (!time) return null

    return /^\d+$/.test(time) ? Number(time) : parseMinutes(time)
  }
}
