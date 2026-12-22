import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { textGroups } from '@/utils/dom'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
import { normalizeString } from '@/utils/parsing'

/** Bold paragraph naming the ingredient list below it, such as "Cake:". */
const GROUP_HEADING = '.recipe-ingredients p:has(> strong)'

/** The page's rating summary, as in "4.3 based on 4 reviews". */
const RATING_PATTERN = /^([\d.]+) based on (\d+) reviews?$/i

/**
 * Nordic Ware's recipe pages carry a hand-written Recipe JSON-LD with no
 * author or description, raw line breaks inside its instruction string, and
 * ingredient headings, blank entries and unescaped HTML entities mixed into
 * `recipeIngredient`. Its rating sits in a second block typed "Recipes". The
 * ingredients and rating are read from the page instead, and the steps from
 * the Directions accordion panel.
 */
export class NordicWare extends AbstractScraper {
  static host() {
    return 'nordicware.com'
  }

  protected override readonly extractors = {
    author: this.author.bind(this),
    description: this.description.bind(this),
    ingredients: this.ingredients.bind(this),
    ratings: this.ratings.bind(this),
    ratingsCount: this.ratingsCount.bind(this),
  } satisfies ScraperExtractors

  /**
   * A first-party publisher: Nordic Ware makes these recipes in-house, and the
   * page credits no one, so the company is the Author
   * (docs/adr/0001-unpublished-fields-are-absent.md). A credit the page
   * publishes wins.
   */
  protected author(prevValue: RecipeFields['author'] | undefined): RecipeFields['author'] {
    return prevValue || 'Nordic Ware'
  }

  /** One step per paragraph of the Directions panel. */
  protected override readonly instructionStructure = {
    item: '.recipe-directions > p',
  }

  /**
   * The JSON-LD and the page's description block are empty, so this uses the
   * meta description, which Nordic Ware writes for each recipe.
   */
  protected description(
    prevValue: RecipeFields['description'] | undefined,
  ): RecipeFields['description'] {
    if (prevValue) return prevValue

    const description = normalizeString(this.$('meta[name="description"]').attr('content'))

    if (!description) {
      throw new ExtractionFailedException('description')
    }

    return description
  }

  /**
   * Each ingredient list, named by the bold paragraph above it. The site
   * writes fractions with a space after the slash ("1 1/ 2 cup"), which is
   * closed up so quantities parse.
   */
  protected ingredients(): RecipeFields['ingredients'] {
    const groups = textGroups(this.$, {
      heading: GROUP_HEADING,
      item: '.recipe-ingredients li',
    }).map(({ name, items }) =>
      createIngredientGroup(
        name,
        items.map((item) => createIngredientItem(item.replace(/(\d)\/ (\d)/g, '$1/$2'))),
      ),
    )

    if (groups.length === 0) {
      throw new NoIngredientsFoundException()
    }

    return groups
  }

  protected ratings(prevValue: RecipeFields['ratings'] | undefined): RecipeFields['ratings'] {
    const match = this.ratingMatch()
    return match ? Number.parseFloat(match[1]) : (prevValue ?? 0)
  }

  protected ratingsCount(
    prevValue: RecipeFields['ratingsCount'] | undefined,
  ): RecipeFields['ratingsCount'] {
    const match = this.ratingMatch()
    return match ? Number.parseInt(match[2], 10) : (prevValue ?? 0)
  }

  private ratingMatch(): RegExpMatchArray | null {
    const text = normalizeString(this.$('.stars-avg-rating .rating-text').first().text())
    return RATING_PATTERN.exec(text)
  }
}
