import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textGroups, textLines, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

/** The sections "Zutaten" or "Zutaten für 4 Personen", and "Zubereitung". */
const HEADING = 'h2.subtitle'
const PARAGRAPH = '.box > p.text'

/** The credits after the last step: "Rezept: Helmut Gote", "Redaktion: Heiko Hillebrand". */
const CREDITS = 'Rezept:'

/** WDR publishes no Recipe Structured Data. The recipe is an article in two sections. */
export class WDR extends AbstractScraper {
  static host() {
    return 'www1.wdr.de'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
    description: () => requiredText(this.$, 'p.einleitung', 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${HEADING}, ${PARAGRAPH}:has(> strong)`,
        item: '.checklist li',
      })
        .filter(({ name }) => name !== 'Zubereitung')
        .map((group) => (group.name?.startsWith('Zutaten') ? { ...group, name: null } : group)),
    instructions: this.instructions.bind(this),
    title: () => requiredText(this.$, 'h1.articleHeader', 'title'),
    yields: this.yields.bind(this),
  } satisfies ScraperExtractors

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const credit = textLines(this.$, `${PARAGRAPH}:contains("${CREDITS}")`)
      .find((line) => line.startsWith(CREDITS))
      ?.slice(CREDITS.length)
      .trim()

    return credit || (prevValue ?? null)
  }

  /** The steps are a list or paragraphs, which go on into the credits. */
  protected instructions(): RecipeFields['instructions'] {
    const steps = textGroups(this.$, { heading: HEADING, item: `.checklist li, ${PARAGRAPH}` })
      .filter(({ name }) => name === 'Zubereitung')
      .flatMap(({ items }) => items)
    const end = steps.findIndex((step) => step.startsWith(CREDITS))

    if (steps.length === 0) throw new ExtractionFailedException('instructions')

    return stringsToInstructions(end === -1 ? steps : steps.slice(0, end))
  }

  protected yields(prevValue: RecipeFields['yields'] | undefined): RecipeFields['yields'] {
    const headings = texts(this.$, HEADING).join('\n')
    const servings = /^Zutaten für (\d.*)/m.exec(headings)?.[1]

    return servings ? parseYields(servings) : (prevValue ?? null)
  }
}
