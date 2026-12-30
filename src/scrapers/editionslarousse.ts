import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { readPageInstructions } from '@/utils/instructions'
import { stripLeadingBullet } from '@/utils/parsing'

/** The text of a block, which has paragraphs, a list, or neither. */
const lines = (block: string) => `${block} li, ${block} p, ${block} .Contents:not(:has(li, p))`

/**
 * Éditions Larousse's Recipe JSON-LD has the names of the ingredient groups as
 * ingredients, or none at all, and joins the steps of a group.
 */
export class EditionsLarousse extends AbstractScraper {
  static host() {
    return 'editions-larousse.fr'
  }

  protected override readonly extractors = {
    equipment: () => new Set(texts(this.$, lines('.Equipment'))),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.Ingredients h2',
        item: lines('.Ingredients'),
      }),
    instructions: this.instructions.bind(this),
    keywords: () => new Set(texts(this.$, '.section_recipe_info .Tags li')),
  } satisfies ScraperExtractors

  /** The steps of a recipe without groups each have a heading: "Etape 1". */
  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    return readPageInstructions(this.$, prevValue, {
      heading: '.Step h2:not(:contains("Etape"))',
      item: lines('.Step'),
    }).map((group) => ({
      ...group,
      items: group.items.map((step) => ({ ...step, value: stripLeadingBullet(step.value) })),
    }))
  }
}
