import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { parseYields } from '@/utils/parse-yields'
import { parseMinutes } from '@/utils/parsing'

const RECIPE = '#left-area'

/** Afghan Kitchen Recipes' microdata has only the name, the image and the rating. */
export class AfghanKitchenRecipes extends AbstractScraper {
  static host() {
    return 'afghankitchenrecipes.com'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, `${RECIPE} .cook-info .fn`, 'author'),
    category: () => new Set(texts(this.$, `${RECIPE} .recipe-tags .type a`)),
    cookTime: () => optionalMinutes(this.$, `${RECIPE} .cook-time .value`),
    description: () => requiredText(this.$, `${RECIPE} .info-left > p`, 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${RECIPE} .info-left > h3`,
        item: `${RECIPE} li.ingredient`,
      }),
    prepTime: () => optionalMinutes(this.$, `${RECIPE} .prep-time .value`),
    siteName: (prevValue) => prevValue || 'Afghan Kitchen Recipes',
    title: () => requiredText(this.$, `${RECIPE} h2.fn`, 'title'),
    totalTime: () => {
      // Hours and minutes are "1:15 h".
      const [time] = texts(this.$, `${RECIPE} .ready-in .value`)
      return time ? parseMinutes(time.replace(/^(\d+):(\d+) h$/, '$1 h $2 m')) : null
    },
    yields: () => parseYields(requiredText(this.$, `${RECIPE} .servings .value`, 'yields')),
  } satisfies ScraperExtractors

  protected override readonly instructionStructure = {
    heading: `${RECIPE} .info-left > h3`,
    item: `${RECIPE} p.instructions`,
  }
}
