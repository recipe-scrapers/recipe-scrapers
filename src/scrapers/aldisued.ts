import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

/** The paragraph above the ingredients: "Zutaten für 4 Portionen". */
const HEADING = '.base-rich-text > p:has(+ ul):contains("Zutaten")'

/**
 * The Recipe JSON-LD of ALDI SÜD's current design leaves the amounts out of the
 * ingredients.
 */
export class AldiSued extends AbstractScraper {
  static host() {
    return 'aldi-sued.de'
  }

  protected override readonly extractors = {
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, { item: `${HEADING} + ul > li` }),
    yields: (prevValue) => {
      const servings = texts(this.$, HEADING)[0]?.split(' für ')[1]
      return prevValue ?? (servings ? parseYields(servings, 'de') : null)
    },
  } satisfies ScraperExtractors
}
