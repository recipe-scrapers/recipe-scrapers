import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException, NoIngredientsFoundException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { isNumber, isPlainObject, isString } from '@/utils'
import { type GuardType, isArrayOf, isNullish, isShape } from '@/utils/guards'
import { stringsToIngredients } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'
import { parseYields } from '@/utils/parse-yields'
import { stripLeadingBullet } from '@/utils/parsing'

const isTexts = isArrayOf(isShape({ text: isString }))
const isLabels = isNullish(isArrayOf(isShape({ displayName: isString })))

const isRecipe = isShape({
  id: isString,
  name: isString,
  description: isNullish(isString),
  ingredients: isTexts,
  instructions: isShape({ steps: isTexts }),
  servings: isNullish(isNumber),
  durations: isNullish(
    isShape({
      prepTime: isNullish(isNumber),
      cookTime: isNullish(isNumber),
      totalTime: isNullish(isNumber),
    }),
  ),
  images: isNullish(isArrayOf(isShape({ url: isNullish(isString) }))),
  labels: isNullish(isShape({ mealType: isLabels, cuisine: isLabels, technique: isLabels })),
  nutrition: isNullish(
    isShape({
      components: isNullish(
        isArrayOf(
          isShape({
            code: isShape({ name: isString }),
            value: isNullish(isNumber),
            unit: isShape({ displayName: isString }),
          }),
        ),
      ),
    }),
  ),
  recipeAuthor: isNullish(
    isShape({
      author: isNullish(
        isShape({
          value: isNullish(
            isShape({
              name: isNullish(isString),
              firstName: isNullish(isString),
              lastName: isNullish(isString),
            }),
          ),
        }),
      ),
    }),
  ),
})

type AppRecipe = GuardType<typeof isRecipe>

const NUTRIENTS: Readonly<Record<string, string>> = {
  ENERC_KCAL: 'calories',
  FAT: 'fatContent',
  FASAT: 'saturatedFatContent',
  FATRN: 'transFatContent',
  CHOCDF: 'carbohydrateContent',
  SUGAR: 'sugarContent',
  PROCNT: 'proteinContent',
  FIBTG: 'fiberContent',
  CHOLE: 'cholesterolContent',
  NA: 'sodiumContent',
}

/** The number some members type before a step: "2. Add in 1 cup of…". */
const STEP_NUMBER = /^\d+\.\s+/

/** The script with the app's data, whose keys are requests: "…/GetRecipe_10,35,49". */
const DATA_SCRIPT = /^\s*var hydrate = (\{.*\});?\s*$/s
const RECIPE_REQUEST = 'whisk.x.recipe.v1.RecipeAPI/GetRecipe_'

/**
 * Samsung Food's recipes are pasted in by its members, some of whom type
 * their own bullets and step numbers. A recipe written in the app has no
 * Recipe Structured Data, only the app's data.
 */
export class SamsungFood extends AbstractScraper {
  static host() {
    return 'app.samsungfood.com'
  }

  private readonly recipe = this.readRecipe()

  protected override readonly extractors = {
    author: (prevValue) => {
      const { name, firstName, lastName } = this.recipe?.recipeAuthor?.author?.value ?? {}
      return this.required(
        'author',
        prevValue || name || [firstName, lastName].filter(Boolean).join(' '),
      )
    },
    category: (prevValue) => prevValue ?? this.labels('mealType'),
    cookTime: (prevValue) => prevValue ?? (this.recipe?.durations?.cookTime || null),
    cookingMethod: (prevValue) => prevValue || [...this.labels('technique')].join(', ') || null,
    cuisine: (prevValue) => prevValue ?? this.labels('cuisine'),
    description: (prevValue) => prevValue || this.recipe?.description || null,
    image: (prevValue) => this.required('image', prevValue || this.recipe?.images?.[0]?.url),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    nutrients: (prevValue) => prevValue ?? this.nutrients(),
    prepTime: (prevValue) => prevValue ?? (this.recipe?.durations?.prepTime || null),
    title: (prevValue) => this.required('title', prevValue || this.recipe?.name),
    totalTime: (prevValue) => {
      const { prepTime, cookTime, totalTime } = this.recipe?.durations ?? {}
      return prevValue ?? (totalTime || (prepTime ?? 0) + (cookTime ?? 0) || null)
    },
    yields: (prevValue) => {
      const servings = this.recipe?.servings
      return prevValue || (servings ? parseYields(String(servings)) : null)
    },
  } satisfies ScraperExtractors

  /** The recipe of this page. The data can have others, such as recommendations. */
  private readRecipe(): AppRecipe | null {
    const [json] = this.$('script')
      .toArray()
      .map((script) => DATA_SCRIPT.exec(this.$(script).text())?.[1])
      .filter(isString)

    if (!json) return null

    let data: unknown

    try {
      data = JSON.parse(json)
    } catch {
      return null
    }

    const address = this.$('link[rel="canonical"]').attr('href') ?? this.url
    const id = /\/recipes\/([^/?#]+)/.exec(address)?.[1]

    return (
      Object.entries(isPlainObject(data) ? data : {})
        .filter(([request]) => request.startsWith(RECIPE_REQUEST))
        .map(([, response]) => (isPlainObject(response) ? response.recipe : null))
        .filter(isRecipe)
        .find((recipe) => recipe.id === id) ?? null
    )
  }

  private required(field: keyof RecipeFields, value: string | null | undefined): string {
    if (!value) throw new ExtractionFailedException(field)

    return value
  }

  private labels(kind: 'cuisine' | 'mealType' | 'technique'): Set<string> {
    return new Set(this.recipe?.labels?.[kind]?.map(({ displayName }) => displayName))
  }

  private nutrients(): RecipeFields['nutrients'] {
    const nutrients = new Map<string, string>()

    for (const { code, value, unit } of this.recipe?.nutrition?.components ?? []) {
      const name = NUTRIENTS[code.name]
      if (name && value) {
        nutrients.set(name, `${Math.round(value * 100) / 100} ${unit.displayName}`)
      }
    }

    return nutrients
  }

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    const ingredients =
      prevValue ?? stringsToIngredients((this.recipe?.ingredients ?? []).map(({ text }) => text))

    if (ingredients[0]?.items.length === 0) throw new NoIngredientsFoundException()

    return ingredients.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, value: stripLeadingBullet(item.value) })),
    }))
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const instructions =
      prevValue ??
      stringsToInstructions((this.recipe?.instructions.steps ?? []).map(({ text }) => text))

    if (instructions[0]?.items.length === 0) throw new ExtractionFailedException('instructions')

    return instructions.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, value: item.value.replace(STEP_NUMBER, '') })),
    }))
  }
}
