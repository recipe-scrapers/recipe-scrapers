import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

const INGREDIENTS = '.field-name-field-skladniki'
const METHOD = '.field-name-field-przygotowanie'

/** Kwestia Smaku's microdata has no ingredients, steps or yield. */
export class KwestiaSmaku extends AbstractScraper {
  static host() {
    return 'kwestiasmaku.com'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, '.field-name-field-przepisy a')),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${INGREDIENTS} .wyroznione`,
        item: `${INGREDIENTS} li`,
      }),
    keywords: () => new Set(texts(this.$, '.field-name-field-tagi a')),
    yields: () => {
      const [servings] = texts(this.$, '.field-name-field-ilosc-porcji')
      return servings ? parseYields(servings) : null
    },
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    heading: `${METHOD} .wyroznione`,
    item: `${METHOD} li`,
  }
}
