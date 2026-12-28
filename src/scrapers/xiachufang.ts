import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { texts } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'
import { normalizeString } from '@/utils/parsing'

/**
 * A Chinese recipe site, whose pages declare no language. Its mobile Host,
 * m.xiachufang.com, is not registered: its markup has not been checked.
 */
export class Xiachufang extends AbstractScraper {
  static host() {
    return 'xiachufang.com'
  }

  protected override readonly extractors = {
    siteName: this.siteName.bind(this),
    title: this.title.bind(this),
    image: this.image.bind(this),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    keywords: this.keywords.bind(this),
  } satisfies ScraperExtractors

  /**
   * The page's metadata declares no site name; this one is its logo. A site
   * name describes the Host, so the Scraper may state it.
   */
  protected siteName(prevValue: RecipeFields['siteName'] | undefined): RecipeFields['siteName'] {
    return prevValue || '下厨房'
  }

  /** The heading. The Structured Data can name only the dish, such as "焗饭". */
  protected title(prevValue: RecipeFields['title'] | undefined): RecipeFields['title'] {
    const title = texts(this.$, 'h1.page-title')[0] ?? prevValue

    if (!title) throw new ExtractionFailedException('title')

    return title
  }

  /** The page's photo. The Structured Data has a cropped thumbnail of it. */
  protected image(prevValue: RecipeFields['image'] | undefined): RecipeFields['image'] {
    const src = this.$('.recipe-show .cover img').attr('src')
    const image = src && /^https?:/.test(src) ? src : prevValue

    if (!image) throw new ExtractionFailedException('image')

    return image
  }

  /**
   * The rows of the ingredients table, with the amount before the name. The
   * Structured Data joins the two without a space and has no groups.
   */
  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const groups: RecipeFields['ingredients'] = []
    let group = createIngredientGroup(null)

    for (const row of this.$('.ings tr').toArray()) {
      const $row = this.$(row)
      const name = normalizeString($row.find('.name').text())

      if ($row.hasClass('delimiter')) {
        group = createIngredientGroup(name || null)
      } else if (name) {
        const amount = normalizeString($row.find('.unit').text())
        if (group.items.length === 0) groups.push(group)
        group.items.push(createIngredientItem(`${amount} ${name}`.trim()))
      }
    }

    return groups.length > 0 ? groups : (prevValue ?? [])
  }

  /**
   * The page's steps. The Structured Data joins them into one text. Read here
   * and not with an `instructionStructure`, which would join the two sentences
   * on either side of a `<br>`.
   */
  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const steps = this.$('.steps li .text')
      .toArray()
      .map((step) => {
        const $step = this.$(step).clone()
        $step.find('br').replaceWith(' ')
        return normalizeString($step.text())
      })
      .filter(Boolean)

    return steps.length > 0 ? stringsToInstructions(steps) : (prevValue ?? [])
  }

  /**
   * The page's categories. The Structured Data adds search phrases, such as
   * "焗饭怎么做" ("how to make baked rice").
   */
  protected keywords(prevValue: RecipeFields['keywords'] | undefined): RecipeFields['keywords'] {
    const categories = texts(this.$, '.recipe-cats a')

    return categories.length > 0 ? new Set(categories) : (prevValue ?? new Set())
  }
}
