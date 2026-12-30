import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { textGroups } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'

/** Only some pages have an `id` on their headings. */
const INGREDIENTS = 'h2:contains("Zutaten") ~ .divide-y'

const LIST = {
  heading: `${INGREDIENTS} > .font-bold`,
  item: `${INGREDIENTS} > :not(.font-bold)`,
  // A line about the product to buy, and labels such as "im Angebot".
  exclude: '.text-xs, .border',
}

/** The last group is what to cook with: a wok, a sushi mat. */
const EQUIPMENT = 'Hilfreich für die Zubereitung'

const STEPS = 'h2:contains("Zubereitung") + div'

/**
 * Reishunger's Recipe JSON-LD has no steps, and lists the equipment among the
 * ingredients.
 */
export class Reishunger extends AbstractScraper {
  static host() {
    return 'reishunger.de'
  }

  protected override readonly extractors = {
    equipment: () =>
      new Set(
        textGroups(this.$, LIST).flatMap(({ name, items }) => (name === EQUIPMENT ? items : [])),
      ),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, LIST).filter(({ name }) => name !== EQUIPMENT),
  } satisfies ScraperExtractors

  /**
   * A step that cooks the rice has a tab for each way to do it. The first one,
   * a pot, needs no equipment that the recipe doesn't name.
   */
  protected override readonly instructionStructure = {
    item: `${STEPS} #kochtopf li, ${STEPS} > div:not(.font-bold):not(:has(#kochtopf))`,
  }
}
