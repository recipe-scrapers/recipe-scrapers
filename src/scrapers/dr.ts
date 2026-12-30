import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { readPageInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

const PARAGRAPH = '.dre-article-body-paragraph'
const METHOD = `section:contains("Fremgangsmåde") ${PARAGRAPH}`

/** A paragraph above the steps: "Opskriften giver cirka 16 styks, afhængig af størrelsen." */
const YIELD_SENTENCE = /^Opskriften giver (?<yields>[^.]+?)(?:, [^.]*)?\.?$/

/** DR publishes no Recipe Structured Data. The recipe is an article in two sections. */
export class DR extends AbstractScraper {
  static host() {
    return 'dr.dk'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '[itemprop="author"] [itemprop="name"]', 'author'),
    description: this.description.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `section:contains("Ingredienser") ${PARAGRAPH}:has(> b)`,
        item: 'section:contains("Ingredienser") .dre-list-item__content',
      }),
    instructions: this.instructions.bind(this),
    title: () => requiredText(this.$, '.dre-article-title__heading', 'title'),
    yields: this.yields.bind(this),
  } satisfies ScraperExtractors

  protected description(): RecipeFields['description'] {
    const description = this.$('meta[property="og:description"]').attr('content')

    if (!description) throw new ExtractionFailedException('description')

    return description
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    return readPageInstructions(this.$, prevValue, { item: METHOD }).map((group) => ({
      ...group,
      items: group.items.filter((item) => !YIELD_SENTENCE.test(item.value)),
    }))
  }

  protected yields(prevValue: RecipeFields['yields'] | undefined): RecipeFields['yields'] {
    const [yields] = texts(this.$, METHOD).flatMap(
      (text) => YIELD_SENTENCE.exec(text)?.groups?.yields ?? [],
    )

    return yields ? parseYields(yields) : (prevValue ?? null)
  }
}
