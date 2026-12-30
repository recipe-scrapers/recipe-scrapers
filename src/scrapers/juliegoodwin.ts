import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textLines, texts } from '@/utils/dom'
import { stringsToIngredients } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes, stripLeadingBullet } from '@/utils/parsing'

const CONTENT = '.content-inner'

/** The number of a step: "STEP 1 |" or "1." */
const STEP_NUMBER = /^(?:STEP \d+ \||\d+\.)\s*/

/**
 * Julie Goodwin's site publishes no Recipe Structured Data, and names its
 * author only as "Julie". Older posts have the ingredients as lines of a
 * heading, newer ones as a list.
 */
export class JulieGoodwin extends AbstractScraper {
  static host() {
    return 'juliegoodwin.com.au'
  }

  protected override readonly extractors = {
    author: () => 'Julie Goodwin',
    cookTime: () => this.time(/^Cooking time [|=] (.+)/),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    prepTime: () => this.time(/^Prep time [|=] (.+)/),
    title: () => requiredText(this.$, 'h1.entry-title', 'title'),
    yields: () => {
      // "Makes 1 Slice = 12 Pieces": a slice is the whole tray.
      const amount = this.fact(/^((?:Serves|Makes) .+)/)
        ?.split('=')
        .at(-1)
      return amount ? parseYields(amount) : null
    },
  } satisfies ScraperExtractors

  protected ingredients(): RecipeFields['ingredients'] {
    const values = textLines(
      this.$,
      `${CONTENT} ul.ingredients li, ${CONTENT} h4:contains("Ingredients") + h5`,
    ).map(stripLeadingBullet)

    if (values.length === 0) throw new NoIngredientsFoundException()

    return stringsToIngredients(values)
  }

  /** The numbered paragraphs. A last one can be a "NOTE". */
  protected instructions(): RecipeFields['instructions'] {
    const steps = texts(this.$, `${CONTENT} p:has(> strong)`)
      .filter((text) => STEP_NUMBER.test(text))
      .map((text) => text.replace(STEP_NUMBER, ''))

    if (steps.length === 0) throw new ExtractionFailedException('instructions')

    return stringsToInstructions(steps)
  }

  /** Reads a line above the recipe: "Serves 6", "Prep time | 15 minutes". */
  private fact(pattern: RegExp): string | null {
    const lines = textLines(this.$, `${CONTENT} .wpb_text_column :is(h2, h3, h4)`)

    return lines.map((line) => pattern.exec(line)?.[1]).find(Boolean) ?? null
  }

  private time(pattern: RegExp): number | null {
    const time = this.fact(pattern)

    return time ? parseMinutes(time) : null
  }
}
