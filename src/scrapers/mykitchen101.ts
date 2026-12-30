import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

const CONTENT = '.post-content'
const YIELD = /^分量\s*[:：]\s*/

/** The number of a step: "1 把烤炉预热". */
const STEP_NUMBER = /^\d{1,2}\s+/

/**
 * MyKitchen101 publishes no Recipe Structured Data. A recipe is the text of a
 * post in Chinese, on a page that says it is in English.
 */
export class MyKitchen101 extends AbstractScraper {
  static host() {
    return 'mykitchen101.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.post-meta .fn', 'author'),
    description: () => requiredText(this.$, `${CONTENT} > p`, 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: `${CONTENT} > p:contains("材料") + ul li`,
      }),
    instructions: () => {
      const steps = texts(this.$, `${CONTENT} > p:contains("做法") ~ p`)
        .filter((text) => STEP_NUMBER.test(text))
        .map((text) => text.replace(STEP_NUMBER, ''))

      return groupsToInstructions([{ name: null, items: steps }])
    },
    title: () => requiredText(this.$, 'h1.entry-title', 'title'),
    yields: () => {
      const amount = texts(this.$, `${CONTENT} > p`).find((text) => YIELD.test(text))
      return amount ? parseYields(amount.replace(YIELD, ''), 'zh') : null
    },
  } satisfies ScraperExtractors
}
