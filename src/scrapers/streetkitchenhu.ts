import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { groupsToIngredients, readPageIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

const HEADER = '.entry-head-mobile'

/** The text of the recipe, in the older and in the current design. */
const CONTENT = ':is(.the-content-div, .recipe-article)'
const PREPARATION = ':is(.the-content-div, .recipe-article.recipe-preparation)'

/** The older design has the ingredients twice. */
const INGREDIENTS = '.ingredients-main'

const PREP_TIME = `${CONTENT} li:contains("Elkészítési idő")`
const COOK_TIME = `${CONTENT} li:contains("Sütési idő")`

/** What comes after the steps: the times, or a paragraph about social media. */
const AFTER_STEPS = `${PREPARATION} > :is(ul:contains("idő:"), p:has(a[href*="facebook.com"]))`

/**
 * The Hungarian Street Kitchen has two designs. The older one has no Recipe
 * Structured Data, and the current one leaves the ingredients and steps out,
 * takes the preparation time for the cooking time, and adds words to the title.
 */
export class StreetKitchenHu extends AbstractScraper {
  static host() {
    return 'streetkitchen.hu'
  }

  protected override readonly extractors = {
    author: (prevValue) => prevValue || requiredText(this.$, '.byline.author .fn-text a', 'author'),
    category: (prevValue) => prevValue ?? new Set(texts(this.$, `${HEADER} .entry-category a`)),
    cookTime: () => optionalMinutes(this.$, COOK_TIME),
    description: (prevValue) => prevValue || requiredText(this.$, '.entry-lead', 'description'),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    keywords: () => new Set(texts(this.$, `${CONTENT} .tags-list a, a[href^="/cimkek/"]`)),
    prepTime: () => optionalMinutes(this.$, PREP_TIME),
    title: () => {
      // Each word of the current design's title is an element of its own.
      const words = texts(this.$, 'h1 .splitted-text')
      return words.join(' ') || requiredText(this.$, `${HEADER} h1`, 'title')
    },
    totalTime: (prevValue) => {
      const prepTime = optionalMinutes(this.$, PREP_TIME)
      const cookTime = optionalMinutes(this.$, COOK_TIME)
      return prevValue ?? ((prepTime ?? 0) + (cookTime ?? 0) || null)
    },
    yields: (prevValue) => {
      const [servings] = texts(this.$, `${INGREDIENTS} .quantity-box`)
      return prevValue || (servings ? parseYields(servings) : null)
    },
  } satisfies ScraperExtractors

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const groups = this.$('.rounded-b-md h5')
      .toArray()
      .map((heading) => {
        const $heading = this.$(heading)
        const [name = null] = texts(this.$, $heading)
        const items = $heading
          .parent()
          .find('input[type="checkbox"] + div')
          .toArray()
          .map((item) => texts(this.$, this.$(item).children()).join(' '))

        return { name, items }
      })

    return groups.some(({ items }) => items.length > 0)
      ? groupsToIngredients(groups)
      : readPageIngredients(this.$, prevValue, {
          heading: `${INGREDIENTS} .ingredient-group h3`,
          item: `${INGREDIENTS} .ingredient-group dd`,
        })
  }

  protected instructions(): RecipeFields['instructions'] {
    const $steps = this.$(`${PREPARATION} > :is(p, ol)`)
    const $end = this.$(AFTER_STEPS).first()
    const $before = $end.length > 0 ? $steps.not($end.nextAll().addBack()) : $steps
    const items = $before.toArray().flatMap((element) => {
      const $element = this.$(element)
      return texts(this.$, $element.is('ol') ? $element.children('li') : $element)
    })

    return groupsToInstructions([{ name: null, items }])
  }
}
