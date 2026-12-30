import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textLines, texts } from '@/utils/dom'
import { readPageIngredients, stringsToIngredients } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

const CONTENT = '.entry__content'
const METHOD = 'Bereidingswijze:'
const META = '.recipe__meta .recipe__meta-title'

/** What follows the last step: "Geniet ervan!", links to other recipes and to social media. */
const CLOSING = /^(?:Geniet ervan|Ook lekker|Volg ons ook op|Bewaar het recept)/

/**
 * Lekker en Simpel's older posts have no Recipe Structured Data. Some have a
 * card for the ingredients, and the steps under the only heading of the text.
 * The others have it all in the text, under "Benodigdheden" and
 * "Bereidingswijze".
 */
export class LekkerEnSimpel extends AbstractScraper {
  static host() {
    return 'lekkerensimpel.com'
  }

  protected override readonly extractors = {
    author: (prevValue) => prevValue || this.meta('meta[name="author"]'),
    category: (prevValue) =>
      prevValue ??
      // The others are the servings and the time.
      new Set(texts(this.$, `${META}:not(:contains("personen"), :contains("bereidingstijd"))`)),
    description: (prevValue) => prevValue || this.meta('meta[property="og:description"]'),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    title: (prevValue) => prevValue || requiredText(this.$, 'h1.hero__title', 'title'),
    totalTime: (prevValue) => {
      const time = this.fact(/^Tijd: (.+)/) ?? this.metaFact('bereidingstijd')
      return prevValue ?? (time ? parseMinutes(time, 'nl') : null)
    },
    yields: (prevValue) => {
      const amount = this.fact(/^Recept voor (.+)/) ?? this.metaFact('personen')
      return prevValue || (amount ? parseYields(amount, 'nl') : null)
    },
  } satisfies ScraperExtractors

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    if (prevValue) return prevValue

    const card = this.$('.recipe__necessities li')
      .toArray()
      .map((item) => {
        const $item = this.$(item)
        const [note] = texts(this.$, $item.find('.description'))
        const [text = ''] = texts(this.$, $item, '.description')
        return note ? `${text} (${note})` : text
      })

    return card.length > 0
      ? stringsToIngredients(card)
      : readPageIngredients(this.$, prevValue, {
          item: `${CONTENT} > :contains("Benodigdheden") + ul li`,
        })
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    if (prevValue) return prevValue

    const lines = this.lines()
    const [heading = METHOD] = texts(this.$, `${CONTENT} > h2.wp-block-heading`)
    const start = lines.indexOf(lines.includes(METHOD) ? METHOD : heading)

    if (start === -1) throw new ExtractionFailedException('instructions')

    const steps = lines.slice(start + 1)
    const end = steps.findIndex((line) => CLOSING.test(line))

    return stringsToInstructions(end === -1 ? steps : steps.slice(0, end))
  }

  private lines(): string[] {
    return textLines(this.$, `${CONTENT} > :is(p, h2)`)
  }

  private fact(pattern: RegExp): string | null {
    return (
      this.lines()
        .map((line) => pattern.exec(line)?.[1])
        .find(Boolean) ?? null
    )
  }

  private metaFact(word: string): string | null {
    return texts(this.$, `${META}:contains("${word}")`)[0] ?? null
  }

  private meta(selector: string): string | null {
    return this.$(selector).attr('content') || null
  }
}
