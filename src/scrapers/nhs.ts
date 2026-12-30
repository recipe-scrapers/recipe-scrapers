import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { textLines } from '@/utils/dom'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

/**
 * NHS Healthier Families' Recipe JSON-LD has no times or servings. The page has
 * them in one paragraph: "Prep: 10 mins<br>Cook: 25 mins<br>Serves 4".
 */
export class NHS extends AbstractScraper {
  static host() {
    return 'nhs.uk'
  }

  protected override readonly extractors = {
    cookTime: (prevValue) => prevValue ?? this.time(/Cook:\s*(\d.*)/),
    prepTime: (prevValue) => prevValue ?? this.time(/Prep:\s*(\d.*)/),
    yields: (prevValue) => {
      const serves = /Serves\s*\d.*/.exec(this.summary())?.[0]
      return prevValue || (serves ? parseYields(serves) : null)
    },
  } satisfies ScraperExtractors

  protected override readonly ingredientGroupStructure = {
    heading: '.bh-recipe-instructions h2:contains("Ingredients") ~ h3',
    item: '.bh-recipe-instructions h2:contains("Ingredients") ~ ul li',
  }

  /** The boxes in the steps are tips: "Not peeling the potatoes means you get more fibre". */
  protected override readonly instructionStructure = {
    item: '.bh-recipe-instructions__method li',
    exclude: '.nhsuk-inset-text',
  }

  private summary(): string {
    const $summary = this.$('.bh-recipe__description p:contains("Serves")').first()

    return textLines(this.$, $summary).join('\n')
  }

  private time(pattern: RegExp): number | null {
    const time = pattern.exec(this.summary())?.[1]

    return time ? parseMinutes(time) : null
  }
}
