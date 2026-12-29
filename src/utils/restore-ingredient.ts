import { HYPHENS } from './amounts'

/** The parts of what `parse-ingredient` returns that describe the line it read. */
interface ParsedLine {
  description: string
  meta?: { sourceText: string }
  descriptionMeasurements?: {
    text: string
    startIndex: number
    endIndex: number
    sourceStartIndex: number | null
    sourceEndIndex: number | null
  }[]
}

/** The two forms of a line that `parseIngredient` was given one of. */
export interface RestoreIngredientContext {
  /** The ingredient as the page wrote it. */
  ingredient: string
  /** The `text` that `prepareIngredient` returned for it. */
  text: string
}

const withoutHyphens = (line: string) => line.replace(new RegExp(HYPHENS, 'g'), ' ')

function commonEndLength(one: string, other: string): number {
  const longest = Math.min(one.length, other.length)
  let length = 0
  while (length < longest && one.at(-1 - length) === other.at(-1 - length)) length++

  return length
}

/** Where a text is, when it is there exactly once. */
function onlyIndexOf(line: string, words: string): number | null {
  const index = line.indexOf(words)

  return index === -1 || line.includes(words, index + 1) ? null : index
}

/**
 * Makes a line that was parsed from the text of `prepareIngredient` describe
 * the page's line again: hyphens that were replaced come back. Positions stay
 * where nothing else changed. In a line whose words were moved they say nothing
 * about the page's line, so they become `null`, as when the parser can't trace one.
 *
 * @param parsed What `parseIngredient` returned for `text`
 * @param context The page's line, and the text that was parsed
 *
 * @example
 * ```ts
 * const { text, options } = prepareIngredient(ingredient, { unitsOfMeasure })
 * const [parsed] = parseIngredient(text, options)
 * const restored = parsed && restoreIngredient(parsed, { ingredient, text })
 * ```
 */
export function restoreIngredient<T extends ParsedLine>(
  parsed: T,
  { ingredient, text }: RestoreIngredientContext,
): T {
  if (text === ingredient) return parsed

  const source = ingredient.trim()
  const read = text.trim()
  const isInPlace = withoutHyphens(read) === withoutHyphens(source)
  let { description } = parsed

  if (isInPlace) {
    // The parser takes the amount from the start, so most descriptions are the line's end.
    const length = commonEndLength(description, read)
    description =
      description.slice(0, description.length - length) + source.slice(source.length - length)
  }

  for (const measurement of parsed.descriptionMeasurements ?? []) {
    const { startIndex, endIndex, sourceStartIndex } = measurement
    const words = withoutHyphens(measurement.text)
    const start = isInPlace ? sourceStartIndex : onlyIndexOf(withoutHyphens(source), words)
    if (start === null) continue

    description =
      description.slice(0, startIndex) +
      source.slice(start, start + words.length) +
      description.slice(endIndex)
  }

  return {
    ...parsed,
    description,
    ...(parsed.meta && { meta: { ...parsed.meta, sourceText: source } }),
    ...(parsed.descriptionMeasurements && {
      descriptionMeasurements: parsed.descriptionMeasurements.map((measurement) => ({
        ...measurement,
        text: description.slice(measurement.startIndex, measurement.endIndex),
        ...(!isInPlace && { sourceStartIndex: null, sourceEndIndex: null }),
      })),
    }),
  }
}
