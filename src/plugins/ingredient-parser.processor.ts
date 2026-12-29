import { PostProcessorPlugin } from '@/abstract-postprocessor-plugin'
import type { IngredientParserOptions } from '@/types/ingredient-parser.interface'
import type { IngredientItem, Ingredients, RecipeFields } from '@/types/recipe.interface'
import { isIngredients } from '@/utils/ingredients'
import { prepareIngredient } from '@/utils/prepare-ingredient'
import { restoreIngredient } from '@/utils/restore-ingredient'

type Parser = Pick<typeof import('parse-ingredient'), 'parseIngredient' | 'unitsOfMeasure'>

let parserPromise: Promise<Parser> | null = null

async function loadParser(): Promise<Parser> {
  parserPromise ??= import('parse-ingredient').catch((error: unknown) => {
    throw new Error(
      'Ingredient parsing requires the optional peer dependency "parse-ingredient". Install it before enabling parseIngredients.',
      { cause: error },
    )
  })

  return parserPromise
}

/**
 * Post-processor plugin that parses ingredient strings into structured data.
 * Uses the parse-ingredient library to extract quantity, unit, and description,
 * with each line prepared for the language it is written in.
 *
 * @see https://github.com/jakeboone02/parse-ingredient
 */
export class IngredientParserPlugin extends PostProcessorPlugin {
  name = 'IngredientParser'
  priority = 50 // Run after HTML stripping

  constructor(private readonly options: IngredientParserOptions = {}) {
    super()
  }

  shouldProcess(field: keyof RecipeFields): boolean {
    return field === 'ingredients'
  }

  async process<T>(field: keyof RecipeFields, value: T, language?: string | null): Promise<T> {
    if (!this.shouldProcess(field)) {
      return value
    }

    if (isIngredients(value)) {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- Ingredients in, Ingredients out; the generic process<T> signature can't express it.
      return this.processIngredients(value, language) as Promise<T>
    }

    return value
  }

  private async processIngredients(
    ingredients: Ingredients,
    language: string | null | undefined,
  ): Promise<Ingredients> {
    const parser = await loadParser()

    return ingredients.map((group) => ({
      name: group.name,
      items: group.items.map((item) => this.parseItem(item, language, parser)),
    }))
  }

  private parseItem(
    item: IngredientItem,
    language: string | null | undefined,
    { parseIngredient, unitsOfMeasure }: Parser,
  ): IngredientItem {
    const { text, options } = prepareIngredient(item.value, {
      unitsOfMeasure,
      language,
      options: this.options,
    })
    const parsed = parseIngredient(text, options)

    // parseIngredient returns an array, we take the first result
    // since we're parsing one ingredient at a time
    const parsedIngredient = parsed[0] ?? null

    return {
      value: item.value,
      parsed:
        parsedIngredient && restoreIngredient(parsedIngredient, { ingredient: item.value, text }),
    }
  }
}
