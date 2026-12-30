import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import type { RecipeFields } from '@/types/recipe.interface'
import { optionalMinutes, requiredText, texts } from '@/utils/dom'
import { readPageIngredients } from '@/utils/ingredients'
import { groupsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'

const HEADER = '.entry-head-mobile'
const CONTENT = '.the-content-div'

/** The page has the ingredients twice. */
const INGREDIENTS = '.ingredients-main'

/** What comes after the steps: the times, or a paragraph about social media. */
const AFTER_STEPS = `${CONTENT} > :is(ul:contains("idő:"), p:has(a[href*="facebook.com"]))`

/** The Hungarian Street Kitchen publishes no Recipe Structured Data. */
export class StreetKitchenHu extends AbstractScraper {
  static host() {
    return 'streetkitchen.hu'
  }

  protected override readonly extractors = {
    author: () => requiredText(this.$, '.byline.author .fn-text a', 'author'),
    category: () => new Set(texts(this.$, `${HEADER} .entry-category a`)),
    cookTime: () => optionalMinutes(this.$, `${CONTENT} li:contains("Sütési idő")`),
    description: () => requiredText(this.$, '.entry-lead', 'description'),
    ingredients: (prevValue) =>
      readPageIngredients(this.$, prevValue, {
        heading: `${INGREDIENTS} .ingredient-group h3`,
        item: `${INGREDIENTS} .ingredient-group dd`,
      }),
    instructions: this.instructions.bind(this),
    keywords: () => new Set(texts(this.$, `${CONTENT} .tags-list a`)),
    prepTime: () => optionalMinutes(this.$, `${CONTENT} li:contains("Elkészítési idő")`),
    title: () => requiredText(this.$, `${HEADER} h1`, 'title'),
    yields: () => {
      const [servings] = texts(this.$, `${INGREDIENTS} .quantity-box`)
      return servings ? parseYields(servings) : null
    },
  } satisfies ScraperExtractors

  protected instructions(): RecipeFields['instructions'] {
    const $paragraphs = this.$(`${CONTENT} > p`)
    const $end = this.$(AFTER_STEPS).first()
    const $steps = $end.length > 0 ? $paragraphs.not($end.nextAll().addBack()) : $paragraphs

    return groupsToInstructions([{ name: null, items: texts(this.$, $steps) }])
  }
}
