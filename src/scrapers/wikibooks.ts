import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts, type TextGroup } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
import { createInstructionGroup, createInstructionItem } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

const INFOBOX = '.infobox'
const SECTION_HEADING = '.mw-heading2'

/**
 * The Wikibooks Cookbook publishes no Recipe Structured Data. A recipe is a
 * wiki page: a box of facts, an introduction, and a section for each part.
 */
export class Wikibooks extends AbstractScraper {
  static host() {
    return 'en.wikibooks.org'
  }

  protected override readonly extractors = {
    category: () => new Set(texts(this.$, this.fact('Category'))),
    description: () => {
      // The line of links above the introduction is the same on every recipe.
      const $introduction = this.$(INFOBOX)
        .nextUntil(SECTION_HEADING)
        .filter('p:not(:has(#displaytitle))')
      return texts(this.$, $introduction)[0] ?? null
    },
    image: this.image.bind(this),
    ingredients: () => {
      const groups = this.section('Ingredients')
      if (groups.length === 0) throw new NoIngredientsFoundException()

      return groups.map(({ name, items }) =>
        createIngredientGroup(name, items.map(createIngredientItem)),
      )
    },
    instructions: () => {
      const groups = this.section('Procedure')
      if (groups.length === 0) throw new ExtractionFailedException('instructions')

      return groups.map(({ name, items }) =>
        createInstructionGroup(name, items.map(createInstructionItem)),
      )
    },
    siteName: () => 'Wikibooks',
    title: () => requiredText(this.$, `${INFOBOX} .infobox-above`, 'title'),
    totalTime: this.totalTime.bind(this),
    yields: () => {
      const [servings] = texts(this.$, this.fact('Servings'))
      return servings ? parseYields(servings) : null
    },
  } satisfies ScraperExtractors

  protected image(): RecipeFields['image'] {
    const image = this.$(`${INFOBOX} .infobox-image img`).attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return new URL(image, 'https://en.wikibooks.org').href
  }

  /** Anyone can write the time, so it can be a text such as "Overnight". */
  protected totalTime(): RecipeFields['totalTime'] {
    const [time] = texts(this.$, this.fact('Time'))

    try {
      return time ? parseMinutes(time) : null
    } catch {
      return null
    }
  }

  /** Selector for the value beside a label in the box of facts. */
  private fact(label: string): string {
    return `${INFOBOX} .infobox-label:contains("${label}") + .infobox-data`
  }

  /** The lists of a section, each named by the subheading above it. */
  private section(id: string): TextGroup[] {
    const groups: TextGroup[] = [{ name: null, items: [] }]
    const $section = this.$(`${SECTION_HEADING}:has(#${id})`).nextUntil(SECTION_HEADING)

    for (const element of $section.filter('.mw-heading3, ul, ol').toArray()) {
      const $element = this.$(element)

      if ($element.is('ul, ol')) {
        groups.at(-1)?.items.push(...texts(this.$, $element.children('li')))
      } else {
        groups.push({ name: texts(this.$, $element.children('h3'))[0] ?? null, items: [] })
      }
    }

    return groups.filter(({ items }) => items.length > 0)
  }
}
