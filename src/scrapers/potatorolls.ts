import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { optionalMinutes, requiredText } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { readPageInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

/**
 * Martin's Famous Potato Rolls' microdata puts `recipeIngredient` on the whole
 * list, and has a time that is empty or malformed ("PT20 Mins").
 */
export class PotatoRolls extends AbstractScraper {
  static host() {
    return 'potatorolls.com'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.ingredient p:has(> strong)',
        item: '.ingredient p:not(:has(> strong))',
      }),
    instructions: this.instructions.bind(this),
    totalTime: () => optionalMinutes(this.$, '#single-recipes-header-details .icon-clock + h6'),
    yields: () =>
      parseYields(
        requiredText(this.$, '#single-recipes-ingredients-footnote p:contains("Serves")', 'yields'),
      ),
  } satisfies ScraperExtractors

  /** The first step of a group names it: "Step 5: Prepare Roast Beef Sliders". */
  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    return readPageInstructions(this.$, prevValue, {
      heading: '.direction h3:contains(":")',
      item: '.direction p',
    }).map((group) => ({ ...group, name: group.name?.replace(/^Step \d+:\s*/, '') || null }))
  }
}
