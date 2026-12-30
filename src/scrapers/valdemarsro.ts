import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { isNumber } from '@/utils'
import { texts } from '@/utils/dom'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

/**
 * Valdemarsro's microdata swaps the times: a recipe shown as "Tid i alt 40
 * min." has a `cookTime` of 40 minutes and a `totalTime` of 20. Its yield is a
 * bare number, where the page says what it counts ("10 stk.").
 */
export class Valdemarsro extends AbstractScraper {
  static host() {
    return 'valdemarsro.dk'
  }

  protected override readonly extractors = {
    cookTime: this.cookTime.bind(this),
    totalTime: this.totalTime.bind(this),
    yields: this.yields.bind(this),
  } satisfies ScraperExtractors

  /** The two published times, shortest first. The longer one is the total. */
  private get times(): number[] {
    return ['cookTime', 'totalTime']
      .flatMap((name) => texts(this.$, `[itemprop="${name}"]`).slice(0, 1))
      .map((text) => parseMinutes(text))
      .filter(isNumber)
      .sort((a, b) => a - b)
  }

  protected cookTime(prevValue: RecipeFields['cookTime'] | undefined): RecipeFields['cookTime'] {
    return (this.times.length === 2 ? this.times[0] : prevValue) ?? null
  }

  protected totalTime(prevValue: RecipeFields['totalTime'] | undefined): RecipeFields['totalTime'] {
    return (this.times.length === 2 ? this.times[1] : prevValue) ?? null
  }

  protected yields(prevValue: RecipeFields['yields'] | undefined): RecipeFields['yields'] {
    const [amount] = texts(this.$, '.recipe-stat:contains("Antal") strong')

    if (amount) return parseYields(amount)
    if (prevValue) return prevValue

    throw new ExtractionFailedException('yields')
  }
}
