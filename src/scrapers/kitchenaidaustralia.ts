import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { optionalMinutes, requiredText } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

const SUMMARY = '.blogRecipe-summary li'

/** A panel of the current design, by its heading. */
const panel = (heading: string) =>
  `.panel-text-two-columns:has(:is(h2, h3, h4):contains("${heading}"))`

/**
 * KitchenAid Australia's Recipe JSON-LD has only the title, image and
 * description. The rest is on the page, which has two designs.
 */
export class KitchenAidAustralia extends AbstractScraper {
  static host() {
    return 'kitchenaid.com.au'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.leftPanel h2:not(:contains("Ingredients"))',
        item: `.leftPanel li, ${panel('Ingredients')} li`,
      }),
    totalTime: (prevValue) =>
      prevValue ?? optionalMinutes(this.$, `${SUMMARY}:contains("Prep & Cook Time") p`),
    yields: (prevValue) =>
      prevValue || parseYields(requiredText(this.$, `${SUMMARY}:contains("Makes") p`, 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: `.rightPanel li, ${panel('Method')} li`,
  }
}
