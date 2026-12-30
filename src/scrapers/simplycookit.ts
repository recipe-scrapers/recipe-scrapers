import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { textLines, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseMinutes, splitToList } from '@/utils/parsing'

/**
 * Simply Cookit's Recipe JSON-LD leaves out some of the ingredients and steps,
 * and has the total time as the cook time. Recipes whose steps are only in the
 * app fail, because their pages have none.
 */
export class SimplyCookit extends AbstractScraper {
  static host() {
    return 'simply-cookit.com'
  }

  protected override readonly extractors = {
    cookTime: () => this.time('Kochzeit'),
    equipment: () =>
      new Set(
        texts(
          this.$,
          '.infos h3:contains("Cookit Zubehör") + p, .infos h3:contains("Küchenutensilien") + p',
        ).flatMap((list) => splitToList(list, ',')),
      ),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.recipe_ingredients li:has(h3)',
        item: '.recipe_ingredients li',
      }),
    prepTime: () => this.time('Vorbereitungszeit'),
    siteName: (prevValue) => prevValue || 'Simply Cookit',
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.recipe_steps li',
    exclude: '.number',
  }

  /** The time is the line above its label. */
  private time(label: string): number | null {
    const [time] = textLines(this.$, `.recipe_time span:contains("${label}")`)

    return time ? parseMinutes(time) : null
  }
}
