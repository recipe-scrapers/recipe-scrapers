import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { requiredText, texts } from '@/utils/dom'
import { groupsToIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

const RECIPE = 'main.recipe'

/** Grimgrains publishes no Recipe Structured Data. */
export class GrimGrains extends AbstractScraper {
  static host() {
    return 'grimgrains.com'
  }

  protected override readonly extractors = {
    description: () => requiredText(this.$, `${RECIPE} .col2 p`, 'description'),
    image: this.image.bind(this),
    ingredients: this.ingredients.bind(this),
    title: () => requiredText(this.$, `${RECIPE} > h1`, 'title'),
    totalTime: () => {
      const [, time] = this.facts()
      return time ? parseMinutes(time) : null
    },
    yields: () => {
      const [servings] = this.facts()
      return servings ? parseYields(servings) : null
    },
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    item: `${RECIPE} .instructions li`,
  }

  protected image(): RecipeFields['image'] {
    const image = this.$(`${RECIPE} > img`).attr('src')

    if (!image) throw new ExtractionFailedException('image')

    return new URL(image, 'https://grimgrains.com/site/').href
  }

  /** The page has a table of names and amounts: "nagaimo", "160 g, grated". */
  protected ingredients(): RecipeFields['ingredients'] {
    const groups = this.$(`${RECIPE} .ingredients`)
      .toArray()
      .flatMap((element) => {
        const $list = this.$(element)
        const names = texts(this.$, $list.children('h3'))

        return names.map((name, index) => ({
          name,
          items: $list
            .children('h3')
            .eq(index)
            .nextUntil('h3')
            .filter('dt')
            .toArray()
            .map((item) => this.ingredient(this.$(item))),
        }))
      })

    return groupsToIngredients(groups)
  }

  private ingredient($item: ReturnType<typeof this.$>): string {
    const [name = ''] = texts(this.$, $item.find('b'))
    const [amount = ''] = texts(this.$, $item.find('u'))

    // "to taste" is not an amount to put before the name.
    if (!/^\d/.test(amount)) return [name, amount].filter(Boolean).join(', ')

    const [quantity, ...notes] = amount.split(', ')

    return [`${quantity} ${name}`, ...notes].join(', ')
  }

  /** The line under the name: "4 servings \u2014 20 minutes". */
  private facts(): string[] {
    return requiredText(this.$, `${RECIPE} > h2`, 'yields').split(/\s*\u2014\s*/)
  }
}
