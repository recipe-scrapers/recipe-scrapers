import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'

/**
 * Sizzlefish publishes its category with escaped markup ("<p>Entree</p>"), and
 * names ingredient groups only on the page.
 */
export class Sizzlefish extends AbstractScraper {
  static host() {
    return 'sizzlefish.com'
  }

  protected override readonly extractors = {
    category: this.category.bind(this),
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.rk_ingredients .rk_group_heading',
    item: '.rk_ingredients li',
  }

  protected category(prevValue: RecipeFields['category'] | undefined): RecipeFields['category'] {
    return new Set(
      [...(prevValue ?? [])].map((value) => value.replaceAll(/<\/?p>|&lt;\/?p&gt;/g, '')),
    )
  }
}
