import { PostProcessorPlugin } from '@/abstract-postprocessor-plugin'
import type { IngredientParserOptions } from '@/types/ingredient-parser.interface'
import type { IngredientItem, Ingredients, RecipeFields } from '@/types/recipe.interface'
import { isIngredients } from '@/utils/ingredients'
import { prepareIngredient } from '@/utils/prepare-ingredient'

type Parser = Pick<typeof import('parse-ingredient'), 'parseIngredient' | 'unitsOfMeasure'>

/** A parsed line, with the metadata that `includeMeta` adds. */
type Parsed = ReturnType<Parser['parseIngredient']>[number]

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

/** Whether two lines differ only in hyphens that became spaces, so positions mean the same. */
function hasSamePositions(text: string, source: string): boolean {
  const withoutHyphens = (line: string) => line.replace(/[-\u2010-\u2013\u2212]/g, ' ')

  return withoutHyphens(text) === withoutHyphens(source)
}

/** Puts the page's own characters back into the measurements of a description. */
function restoreMeasurements(parsed: Parsed, source: string): Parsed {
  let { description } = parsed
  const descriptionMeasurements = parsed.descriptionMeasurements?.map((measurement) => {
    const { startIndex, endIndex, sourceStartIndex, sourceEndIndex } = measurement
    if (sourceStartIndex === null || sourceEndIndex === null) return measurement

    const text = source.slice(sourceStartIndex, sourceEndIndex)
    description = description.slice(0, startIndex) + text + description.slice(endIndex)

    return { ...measurement, text }
  })

  return { ...parsed, description, ...(descriptionMeasurements && { descriptionMeasurements }) }
}

/**
 * Makes the optional metadata of a line that was rewritten for the parser
 * describe the page's line. Positions in a line whose words were moved say
 * nothing about it, so they are `null`, as when the parser can't trace one itself.
 */
function describeSource(parsed: Parsed, text: string, source: string): Parsed {
  if (hasSamePositions(text, source)) {
    return restoreMeasurements(
      { ...parsed, ...(parsed.meta && { meta: { ...parsed.meta, sourceText: source.trim() } }) },
      source.trim(),
    )
  }

  return {
    ...parsed,
    ...(parsed.meta && { meta: { ...parsed.meta, sourceText: source.trim() } }),
    ...(parsed.descriptionMeasurements && {
      descriptionMeasurements: parsed.descriptionMeasurements.map((measurement) => ({
        ...measurement,
        sourceStartIndex: null,
        sourceEndIndex: null,
      })),
    }),
  }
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
        parsedIngredient && text !== item.value
          ? describeSource(parsedIngredient, text, item.value)
          : parsedIngredient,
    }
  }
}
