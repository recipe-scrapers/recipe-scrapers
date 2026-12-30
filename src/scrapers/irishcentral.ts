import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, textGroups, type TextGroup } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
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
    return groupsToIngredients(
      this.parts('Ingredients').map(({ items }) => ({
        name: null,
        items: items.map(stripLeadingBullet),
      })),
    )
  }

  protected instructions(): RecipeFields['instructions'] {
    return groupsToInstructions(
      this.parts('Method', SUGGESTIONS).map(({ name, items }) => ({
        name: name === 'Method' ? null : name,
        items,
      })),
    )
  }

  private parts(...names: string[]): TextGroup[] {
    return textGroups(this.$, { heading: HEADING, item: `${CONTENT} > p` }).filter(
      ({ name }) => name && names.includes(name),
    )
  }
}
