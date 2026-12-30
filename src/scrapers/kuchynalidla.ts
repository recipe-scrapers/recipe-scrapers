import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { optionalMinutes, textGroups } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { splitToList } from '@/utils/parsing'

const CONTENT = '.article-content'

/** What to have at hand, in a text before the steps. */
const EQUIPMENT = 'Potrebujeme'

/** The heading above all steps, which names no part of the recipe. */
const METHOD = 'POSTUP'

/** Kuchy\u0148a Lidla's Recipe JSON-LD has all ingredients as one, and all steps. */
export class KuchynaLidla extends AbstractScraper {
  static host() {
    return 'kuchynalidla.sk'
  }

  protected override readonly extractors = {
    // The JSON-LD has "PT0M" for a recipe that is cooked.
    cookTime: (prevValue) => prevValue || null,
    equipment: () =>
      new Set(
        this.sections().flatMap(({ name, items }) =>
          name === EQUIPMENT ? items.flatMap((item) => splitToList(item, ',')) : [],
        ),
      ),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${CONTENT} .ing h2`,
        item: `${CONTENT} .ing li`,
      }),
    instructions: () =>
      groupsToInstructions(
        this.sections()
          .filter(({ name }) => name !== EQUIPMENT)
          .map(({ name, items }) => ({ name: name === METHOD ? null : name, items })),
      ),
    totalTime: () => optionalMinutes(this.$, `${CONTENT} .recipe-detail._time`),
  } satisfies ScraperExtractors

  private sections() {
    return textGroups(this.$, { heading: `${CONTENT} > h2`, item: `${CONTENT} > p` })
  }
}
