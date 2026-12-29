import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { flattenIngredients, stringsToIngredients } from '@/utils/ingredients'

/** The number before a step: "1- Die Schalotten schälen". Not an amount such as "2-3 EL". */
const STEP_NUMBER = /^\d+-\s+/

const count = (value: string, character: string) => value.split(character).length - 1

/** Joins values that were split at a comma inside parentheses. */
function joinSplitParentheses(values: string[]): string[] {
  const joined: string[] = []

  for (const value of values) {
    const last = joined.at(-1)

    if (last !== undefined && count(last, '(') > count(last, ')')) {
      joined[joined.length - 1] = `${last}, ${value}`
    } else {
      joined.push(value)
    }
  }

  return joined
}

/**
 * Französisch Kochen's Recipe JSON-LD is made from the article's text: the
 * ingredients are split at every comma, even in "Blätterteig (Quadratisch,
 * oder 2 runde)", and the steps keep their numbers. The author is only
 * readable in the byline.
 */
export class FranzoesischKochen extends AbstractScraper {
  static host() {
    return 'franzoesischkochen.de'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
  } satisfies ScraperExtractors

  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    const [byline] = texts(this.$, '.actual-meta .author a')
    const author = byline || prevValue

    if (!author) throw new ExtractionFailedException('author')

    return author
  }

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    if (!prevValue) throw new NoIngredientsFoundException()

    return stringsToIngredients(joinSplitParentheses(flattenIngredients(prevValue)))
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    if (!prevValue) throw new ExtractionFailedException('instructions')

    return prevValue.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, value: item.value.replace(STEP_NUMBER, '') })),
    }))
  }
}
