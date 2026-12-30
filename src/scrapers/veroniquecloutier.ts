import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { requiredText, textGroups, texts, type TextGroup } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

const CONTENT = '.text-section'
const HEADING = `${CONTENT} > p:has(> strong)`

/** The headings above all ingredients and all steps, which name no part of the recipe. */
const PART = /^(?:INGRÉDIENTS|PRÉPARATION)$/i

/** Véronique Cloutier's site publishes no Recipe Structured Data. */
export class VeroniqueCloutier extends AbstractScraper {
  static host() {
    return 'veroniquecloutier.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, 'header > span:contains(" par ") > strong', 'author'),
    description: () => requiredText(this.$, '.post-excerpt', 'description'),
    ingredients: () =>
      // The last list has links to other recipes.
      groupsToIngredients(this.lists('ul').filter(({ name }) => name !== 'Voir aussi')),
    instructions: () => groupsToInstructions(this.lists('ol')),
    title: () => requiredText(this.$, 'h1.title', 'title'),
    yields: () => {
      const [servings] = texts(this.$, `${CONTENT} > p:contains("Portions")`)
      return servings ? parseYields(servings) : null
    },
  } satisfies ScraperExtractors

  private lists(list: 'ol' | 'ul'): TextGroup[] {
    return textGroups(this.$, { heading: HEADING, item: `${CONTENT} > ${list} > li` }).map(
      ({ name, items }) => ({ name: name && PART.test(name) ? null : name, items }),
    )
  }
}
