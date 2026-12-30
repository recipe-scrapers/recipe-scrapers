import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textGroups, type TextGroup } from '@/utils/dom'
import { stringsToIngredients } from '@/utils/ingredients'
import { createInstructionGroup, createInstructionItem } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { stripLeadingBullet } from '@/utils/parsing'

const CONTENT = '.article-content'
const SUGGESTIONS = 'Serving suggestions'

/** Bold paragraphs that start a part of the recipe. An `h3` ends the last one. */
const HEADING = [
  `${CONTENT} > h3`,
  ...['Serves:', 'Ingredients', 'Method', SUGGESTIONS].map(
    (label) => `${CONTENT} > p:has(> strong:contains("${label}"))`,
  ),
].join(', ')

/** IrishCentral publishes no Recipe Structured Data. A recipe is part of an article. */
export class IrishCentral extends AbstractScraper {
  static host() {
    return 'irishcentral.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.article-header-byline-author', 'author'),
    description: () => requiredText(this.$, '.article-header-abstract', 'description'),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    title: () => requiredText(this.$, '.article-header-title', 'title'),
    yields: () =>
      parseYields(requiredText(this.$, `${CONTENT} strong:contains("Serves:")`, 'yields')),
  } satisfies ScraperExtractors

  /** Each ingredient is a paragraph: "- 250g shortcrust pastry". */
  protected ingredients(): RecipeFields['ingredients'] {
    const [group] = this.parts('Ingredients')

    if (!group) throw new NoIngredientsFoundException()

    return stringsToIngredients(group.items.map(stripLeadingBullet))
  }

  protected instructions(): RecipeFields['instructions'] {
    const groups = this.parts('Method', SUGGESTIONS)

    if (groups.length === 0) throw new ExtractionFailedException('instructions')

    return groups.map(({ name, items }) =>
      createInstructionGroup(name === 'Method' ? null : name, items.map(createInstructionItem)),
    )
  }

  private parts(...names: string[]): TextGroup[] {
    return textGroups(this.$, { heading: HEADING, item: `${CONTENT} > p` }).filter(
      ({ name }) => name && names.includes(name),
    )
  }
}
