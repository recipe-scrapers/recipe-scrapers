import type { Cheerio } from 'cheerio'
import type { AnyNode } from 'domhandler'

import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { optionalMinutes, requiredText, type TextGroup, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'

/** The ingredients in the two forms of the current design, which has them twice. */
const CARD = '.rc_ingredients_m, .fmc_ingredients:has(.fmc_ingredients_ul)'
const CARD_HEADING = '.ingredient-title-padding, h4:not(:contains("Ingredients"))'

const NUTRIENTS: Readonly<Record<string, string>> = {
  Calories: 'calories',
  Protein: 'proteinContent',
  Fats: 'fatContent',
  Carbs: 'carbohydrateContent',
  Sodium: 'sodiumContent',
  Fiber: 'fiberContent',
  Sugar: 'sugarContent',
}

/**
 * Fit Men Cook's Recipe JSON-LD has no servings, and on some pages no
 * ingredients, steps or times either. The page has two designs.
 */
export class FitMenCook extends AbstractScraper {
  static host() {
    return 'fitmencook.com'
  }

  protected override readonly extractors = {
    // The JSON-LD has only the first category. The later lists are for other recipes.
    category: (prevValue) => {
      const categories = texts(this.$, this.$('.fmc_grid_cat').first().find('a'))
      return categories.length > 0 ? new Set(categories) : (prevValue ?? new Set())
    },
    cookTime: (prevValue) => prevValue ?? this.time('cook'),
    ingredients: () => {
      const card = this.cardIngredients()
      return groupsToIngredients(card.length > 0 ? card : this.nestedIngredients())
    },
    nutrients: this.nutrients.bind(this),
    prepTime: (prevValue) => prevValue ?? this.time('prep'),
    totalTime: (prevValue) => prevValue ?? this.time('total'),
    yields: (prevValue) =>
      prevValue ||
      parseYields(
        requiredText(this.$, '.fmc_nos span, h4:contains("Ingredients for")', 'yields').replace(
          'Ingredients for ',
          '',
        ),
      ),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: '.rc_steps .rc_step',
  }

  /** The current design: headings and lists next to each other. */
  private cardIngredients(): TextGroup[] {
    const groups: TextGroup[] = [{ name: null, items: [] }]
    const $elements = this.$(CARD).first().find(`${CARD_HEADING}, li:not(.note)`)

    for (const element of $elements.toArray()) {
      const $element = this.$(element)

      if ($element.is('li')) {
        groups.at(-1)?.items.push(this.cardIngredient($element))
      } else {
        const [name = null] = texts(this.$, $element)
        groups.push({ name, items: [] })
      }
    }

    return groups.filter(({ items }) => items.length > 0)
  }

  /** An ingredient without the product for sale, and with its note in parentheses. */
  private cardIngredient($item: Cheerio<AnyNode>): string {
    const [text = ''] = texts(this.$, $item, 'ul, .custom-product-details')
    const notes = texts(this.$, $item.find('.note')).map((note) => `(${note})`)

    // The asterisk refers to a legend: "* Optional".
    return [text.replace(/\s*\*$/, ''), ...notes].join(' ')
  }

  /**
   * The older design: a group is a list inside the main one, and the main list
   * goes on after it. The ungrouped ingredients come first, so that none joins
   * the group above it.
   */
  private nestedIngredients(): TextGroup[] {
    const $items = this.$('.fmc_ingredients > ul > li')
    const $groups = $items.filter(':has(ul)')

    return [
      { name: null, items: texts(this.$, $items.not($groups)) },
      ...$groups.toArray().map((group) => {
        const $group = this.$(group)
        const [name = null] = texts(this.$, $group.children('strong'))
        return { name, items: texts(this.$, $group.find('li')) }
      }),
    ]
  }

  protected nutrients(): RecipeFields['nutrients'] {
    const nutrients = new Map<string, string>()

    for (const row of this.$('.fmc_macro').toArray()) {
      const [label = ''] = texts(this.$, this.$(row), 'span')
      const [amount] = texts(this.$, this.$(row).find('span'))
      const name = NUTRIENTS[label]

      if (name && amount) nutrients.set(name, amount)
    }

    return nutrients
  }

  private time(name: 'cook' | 'prep' | 'total'): number | null {
    return optionalMinutes(this.$, `.fmc_${name} .fmc_amount`)
  }
}
