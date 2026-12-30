import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { groupLines, optionalMinutes, requiredText, textLines, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

const META = '.article-meta'
const METHOD = 'Bereiding'

/**
 * Keuken\u2665Liefde publishes no Recipe Structured Data. In older posts the
 * recipe is part of the text.
 */
export class KeukenLiefde extends AbstractScraper {
  static host() {
    return 'keukenliefde.nl'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, `${META} .article-author`, 'author'),
    category: () => new Set(texts(this.$, `${META} .gerecht`)),
    description: this.description.bind(this),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        item: '#clipboard-ingredients li, .entry > p:contains("Ingredi\u00ebnten") + ul li',
      }),
    instructions: this.instructions.bind(this),
    title: () => requiredText(this.$, 'h1.article-title', 'title'),
    totalTime: () => optionalMinutes(this.$, `${META} .tijd`),
    yields: () => {
      const [servings] = texts(this.$, `${META} .aantal`)
      return servings ? parseYields(servings) : null
    },
  } satisfies ScraperExtractors

  protected description(): RecipeFields['description'] {
    const description = this.$('meta[property="og:description"]').attr('content')

    if (!description) throw new ExtractionFailedException('description')

    return description
  }

  protected instructions(): RecipeFields['instructions'] {
    const steps = texts(this.$, '#prep .preparation :is(p, li)')

    if (steps.length > 0) return groupsToInstructions([{ name: null, items: steps }])

    // The text ends with "Enjoy!" and links to the categories.
    const lines = textLines(this.$, '.article .entry > p')
    const end = lines.indexOf('Enjoy!')
    const groups = groupLines(
      end === -1 ? lines : lines.slice(0, end),
      (line) => line === METHOD,
    ).filter(({ name }) => name === METHOD)

    return groupsToInstructions(groups.map(({ items }) => ({ name: null, items })))
  }
}
