import { AbstractScraper, type ScraperExtractors } from '@/abstract-scraper'
import { ExtractionFailedException } from '@/exceptions'
import type { RecipeFields } from '@/types/recipe.interface'
import { isNumber, isPlainObject, isString } from '@/utils'
import { type GuardType, isArrayOf, isNullish, isShape } from '@/utils/guards'
import { stringsToIngredients } from '@/utils/ingredients'
import { stringsToInstructions } from '@/utils/instructions'

const isRecipe = isShape({
  name: isString,
  description: isNullish(isString),
  preparationTimeInMinutes: isNullish(isNumber),
  activePreparationTimeInMinutes: isNullish(isNumber),
  ingredients: isArrayOf(
    isShape({
      name: isString,
      displayIngredientQuantity: isNullish(isNumber),
      displayUnitOfMeasurement: isNullish(isString),
    }),
  ),
  preparationInstructions: isArrayOf(isShape({ body: isString })),
})

type PicnicRecipe = GuardType<typeof isRecipe>

/** A script of a Next.js app that adds a piece of text to the app's data. */
const DATA_SCRIPT = /^\s*self\.__next_f\.push\((\[1,.*\])\)\s*$/s

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** The first value of a `recipe` property, at any depth, that has a recipe's shape. */
function findRecipe(data: unknown): PicnicRecipe | null {
  if (isPlainObject(data) && isRecipe(data.recipe)) return data.recipe

  const values = Array.isArray(data) ? data : isPlainObject(data) ? Object.values(data) : []

  for (const value of values) {
    const recipe = findRecipe(value)
    if (recipe) return recipe
  }

  return null
}

/**
 * Picnic's older pages have Recipe Structured Data. On the current ones the
 * recipe is in the page's app data. The steps mark ingredients in Markdown bold
 * ("**2 EL Öl**"). The page publishes no site name; this one is from its title.
 */
export class Picnic extends AbstractScraper {
  static host() {
    return 'picnic.app'
  }

  private readonly recipe = this.readRecipe()

  protected override readonly extractors = {
    author: (prevValue) => prevValue || 'Picnic',
    description: (prevValue) => prevValue || this.recipe?.description || null,
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    prepTime: (prevValue) => prevValue ?? (this.recipe?.activePreparationTimeInMinutes || null),
    siteName: (prevValue) => prevValue || 'Picnic',
    title: (prevValue) => {
      const title = prevValue || this.recipe?.name
      if (!title) throw new ExtractionFailedException('title')
      return title
    },
    totalTime: (prevValue) => prevValue ?? (this.recipe?.preparationTimeInMinutes || null),
  } satisfies ScraperExtractors

  /** The app's data is text with a row per value: `5:["$","div",null,{…}]`. */
  private readRecipe(): PicnicRecipe | null {
    const text = this.$('script')
      .toArray()
      .map((script) => {
        const data = parseJson(DATA_SCRIPT.exec(this.$(script).text())?.[1] ?? '')
        return Array.isArray(data) && isString(data[1]) ? data[1] : ''
      })
      .join('')

    for (const row of text.split('\n')) {
      if (!row.includes('"preparationInstructions"')) continue

      const recipe = findRecipe(parseJson(row.slice(row.indexOf(':') + 1)))
      if (recipe) return recipe
    }

    return null
  }

  protected ingredients(
    prevValue: RecipeFields['ingredients'] | undefined,
  ): RecipeFields['ingredients'] {
    if (prevValue || !this.recipe) throw new ExtractionFailedException('ingredients')

    return stringsToIngredients(
      this.recipe.ingredients.map((ingredient) =>
        [ingredient.displayIngredientQuantity, ingredient.displayUnitOfMeasurement, ingredient.name]
          .filter(Boolean)
          .join(' '),
      ),
    )
  }

  protected instructions(
    prevValue: RecipeFields['instructions'] | undefined,
  ): RecipeFields['instructions'] {
    const steps =
      prevValue ??
      stringsToInstructions((this.recipe?.preparationInstructions ?? []).map(({ body }) => body))

    if (steps[0]?.items.length === 0) throw new ExtractionFailedException('instructions')

    return steps.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, value: item.value.replaceAll('**', '') })),
    }))
  }
}
