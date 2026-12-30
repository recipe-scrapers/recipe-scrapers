import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { isNumber, isString } from '@/utils'
import { embeddedPayload } from '@/utils/embedded-payload'
import { type GuardType, isArrayOf, isNullish, isShape, isUrl } from '@/utils/guards'
import { createIngredientGroup, createIngredientItem } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { splitToList } from '@/utils/parsing'
import { createRating, parseAverage } from '@/utils/ratings'

const isTerms = isArrayOf(isShape({ title: isString }))

const isRecipe = isShape({
  title: isString,
  summary: isNullish(isString),
  image: isArrayOf(isShape({ url: isUrl })),
  chefs: isTerms,
  cuisines: isTerms,
  types: isTerms,
  dietaryRequirements: isTerms,
  keywords: isNullish(isString),
  time: isNullish(isNumber),
  servingSize: isNullish(isNumber),
  averageRating: isNullish(isString),
  recipeIngredients: isArrayOf(
    isShape({
      heading: isNullish(isString),
      label: isNullish(isString),
      ingredient: isNullish(isTerms),
    }),
  ),
  method: isArrayOf(isShape({ description: isNullish(isString) })),
})

const isPage = isShape({ props: isShape({ pageProps: isShape({ recipe: isRecipe }) }) })

const titles = (terms: GuardType<typeof isTerms> | undefined) =>
  new Set(terms?.map((term) => term.title))

/**
 * The recipe is in the page's app data. Mob's older pages have no Recipe
 * Structured Data. The current ones give the amounts only to members, and their
 * JSON-LD leaves out the names of the Ingredient Groups.
 */
export class Mob extends AbstractScraper {
  static host() {
    return 'mob.co.uk'
  }

  private readonly recipe = embeddedPayload(this.$, {
    selector: '#__NEXT_DATA__',
    parse: (data) => (isPage(data) ? data.props.pageProps.recipe : null),
  })

  protected override readonly extractors = {
    author: () => this.required('author', [...titles(this.recipe()?.chefs)].join(', ')),
    category: () => titles(this.recipe()?.types),
    cuisine: () => titles(this.recipe()?.cuisines),
    description: () => this.required('description', this.recipe()?.summary),
    dietaryRestrictions: () => titles(this.recipe()?.dietaryRequirements),
    image: (prevValue) => this.required('image', this.recipe()?.image[0]?.url ?? prevValue),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    keywords: () => new Set(splitToList(this.recipe()?.keywords ?? '', ',')),
    rating: this.rating.bind(this),
    title: () => this.required('title', this.recipe()?.title),
    totalTime: () => this.recipe()?.time || null,
    yields: this.yields.bind(this),
  } satisfies ScraperExtractors

  private required(field: keyof RecipeFields, value: string | null | undefined): string {
    if (!value) throw new ExtractionFailedException(field)

    return value
  }

  protected ingredients(): RecipeFields['ingredients'] {
    const groups: RecipeFields['ingredients'] = []

    for (const { heading, label, ingredient } of this.recipe()?.recipeIngredients ?? []) {
      // An ingredient can have alternatives after it, which the page doesn't show.
      const text = label || ingredient?.[0]?.title

      if (heading) groups.push(createIngredientGroup(heading, []))

      if (text) {
        if (groups.length === 0) groups.push(createIngredientGroup(null, []))
        groups.at(-1)?.items.push(createIngredientItem(text))
      }
    }

    if (groups.length === 0) throw new NoIngredientsFoundException()

    return groups.filter((group) => group.items.length > 0)
  }

  protected instructions(): RecipeFields['instructions'] {
    const steps = (this.recipe()?.method ?? [])
      .map(({ description }) => description?.replaceAll('</p>', '</p> ') ?? '')
      .filter(Boolean)

    if (steps.length === 0) throw new ExtractionFailedException('instructions')

    return stringsToInstructions(steps)
  }

  /** The page's app data has no number of ratings, but the current JSON-LD does. */
  protected rating(prevValue: RecipeFields['rating'] | undefined): RecipeFields['rating'] {
    if (prevValue) return prevValue

    const average = parseAverage(this.recipe()?.averageRating ?? '')

    return createRating(Math.round(average * 100) / 100, null)
  }

  protected yields(): RecipeFields['yields'] {
    const servings = this.recipe()?.servingSize

    if (!servings) throw new ExtractionFailedException('yields')

    return parseYields(String(servings))
  }
}
