import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textLines, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

const CONTENT = '.entry__content'
const METHOD = 'Bereidingswijze:'

/** What follows the last step: "Geniet ervan!", links to other recipes and to social media. */
const CLOSING = /^(?:Geniet ervan|Ook lekker|Volg ons ook op)/

/**
 * Lekker en Simpel's older posts have no recipe card, and so no Recipe
 * Structured Data. The recipe is in the text, under "Benodigdheden" and
 * "Bereidingswijze".
 */
export class LekkerEnSimpel extends AbstractScraper {
  static host() {
    return 'lekkerensimpel.com'
  }

  protected override readonly extractors = {
    author: (prevValue) => prevValue || this.meta('meta[name="author"]'),
    category: (prevValue) =>
      prevValue ?? new Set(texts(this.$, '.recipe__meta .recipe__meta-title')),
    description: (prevValue) => prevValue || this.meta('meta[property="og:description"]'),
    ingredients: (prevValue) =>
      prevValue ??
      readPageIngredients(this.$, prevValue, {
        item: `${CONTENT} > :contains("Benodigdheden") + ul li`,
      }),
    instructions: this.instructions.bind(this),
    title: (prevValue) => prevValue || requiredText(this.$, 'h1.hero__title', 'title'),
    totalTime: (prevValue) => {
      const time = this.fact(/^Tijd: (.+)/)
      return prevValue ?? (time ? parseMinutes(time, 'nl') : null)
    },
    yields: (prevValue) => {
      const amount = this.fact(/^Recept voor (.+)/)
      return prevValue || (amount ? parseYields(amount, 'nl') : null)
    },
  } satisfies ScraperExtractors

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    if (prevValue) return prevValue

    const lines = this.lines()
    const start = lines.indexOf(METHOD)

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

  private meta(selector: string): string | null {
    return this.$(selector).attr('content') || null
  }
}
