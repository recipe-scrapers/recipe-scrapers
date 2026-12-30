import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

const SUMMARY = '.blogRecipe-summary li'

/**
 * KitchenAid Australia's Recipe JSON-LD has only the title, image and
 * description. The rest is on the page.
 */
export class KitchenAidAustralia extends AbstractScraper {
  static host() {
    return 'kitchenaid.com.au'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: '.leftPanel h2:not(:contains("Ingredients"))',
        item: '.leftPanel li',
      }),
    totalTime: (prevValue) => {
      const [time] = texts(this.$, `${SUMMARY}:contains("Prep & Cook Time") p`)
      return prevValue ?? (time ? parseMinutes(time) : null)
    },
    yields: (prevValue) =>
      prevValue || parseYields(requiredText(this.$, `${SUMMARY}:contains("Makes") p`, 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.rightPanel li',
  }
}
