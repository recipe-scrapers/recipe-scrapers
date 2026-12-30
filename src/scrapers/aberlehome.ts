import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { groupLines, optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { readLabelledNutrients } from '@/utils/nutrients'
import { parseYields } from '@/utils/parse-yields'
import { stripStepNumber } from '@/utils/parsing'

const CARD = '.mv-create-card'

/**
 * Aberle Home's recipe cards come from the plugin Create, which leaves the
 * Recipe JSON-LD out of some pages, and the groups and the unit of the yield
 * out of all of them.
 */
export class AberleHome extends AbstractScraper {
  static host() {
    return 'aberlehome.com'
  }

  protected override readonly extractors = {
    author: (prevValue) => prevValue || requiredText(this.$, '.posted-by .fn', 'author'),
    category: (prevValue) =>
      prevValue ?? new Set(texts(this.$, `${CARD} .mv-create-category`, 'strong')),
    cookTime: (prevValue) => prevValue ?? this.time('active'),
    cuisine: (prevValue) =>
      prevValue ?? new Set(texts(this.$, `${CARD} .mv-create-cuisine`, 'strong')),
    description: (prevValue) =>
      prevValue || requiredText(this.$, `${CARD} .mv-create-description`, 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${CARD} .mv-create-ingredients h4`,
        item: `${CARD} .mv-create-ingredients li`,
      }),
    instructions: this.instructions.bind(this),
    nutrients: (prevValue) =>
      prevValue ??
      readLabelledNutrients(this.$, {
        row: `${CARD} .mv-create-nutrition-item`,
        labels: {
          'Serving Size': 'servingSize',
          Calories: 'calories',
          'Total Fat': 'fatContent',
          'Saturated Fat': 'saturatedFatContent',
          'Trans Fat': 'transFatContent',
          'Unsaturated Fat': 'unsaturatedFatContent',
          Cholesterol: 'cholesterolContent',
          Sodium: 'sodiumContent',
          Carbohydrates: 'carbohydrateContent',
          Fiber: 'fiberContent',
          Sugar: 'sugarContent',
          Protein: 'proteinContent',
        },
      }),
    prepTime: (prevValue) => prevValue ?? this.time('prep'),
    title: () => requiredText(this.$, `${CARD} .mv-create-title`, 'title'),
    totalTime: (prevValue) => prevValue ?? this.time('total'),
    yields: () =>
      parseYields(
        requiredText(this.$, `${CARD} .mv-create-time-yield .mv-create-time-format`, 'yields'),
      ),
  } satisfies ScraperExtractors

  /** The names of the groups are paragraphs in bold, as are some steps. */
  protected instructions(): RecipeFields['instructions'] {
    const lines = texts(
      this.$,
      `${CARD} .mv-create-instructions > p, ${CARD} .mv-create-instructions li`,
    )

    return groupsToInstructions(
      groupLines(lines.map(stripStepNumber), (line) => line.endsWith(':')),
    )
  }

  private time(name: string): number | null {
    return optionalMinutes(this.$, `${CARD} .mv-create-time-${name} .mv-create-time-format`)
  }
}
