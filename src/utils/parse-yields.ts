import { formatAmount } from './amounts'
import { numbersInEnglish } from './numbers'
import {
  ITEM_NAMES,
  nameFor,
  OPTIONAL_PLURAL,
  removeLeadIn,
  removeNumberedRemarks,
  splitYield,
} from './yield-parts'

/**
 * What a yield's number counts: servings, items made (cookies, loaves), or a
 * measure of the result (cups, batches). Only `servings` is a serving count
 * that nutrition can be divided by: `items` covers "12 cookies" and "1 cake".
 */
export type YieldKind = 'servings' | 'items' | 'measure'

/** A yield read by `readYield`. */
export interface YieldReading {
  /** The number of servings, items or units; the lower end of a range. A dozen counts as 12. */
  quantity: number
  /** The upper end of a range such as "4-6 servings", or `null`. */
  upperQuantity: number | null
  /** What the quantity counts, or `null` when its unit is not recognized, as in "9 rice balls". */
  kind: YieldKind | null
  /**
   * The words for what the quantity counts: "servings", "cookies", or the
   * text's own words for a unit that is not recognized, such as "rice balls".
   * `null` when those words hold another number, as in "9 large or 16 small".
   */
  unit: string | null
}

const LINE_BREAK = /\r\n|[\n\r\u2028\u2029]/

/**
 * Returns the parenthetical text in a yield ("(about 120 to 160 crackers)"):
 * from the first `(` to the last `)` on the first line that has both. This
 * is what `/\(.*\)/` matched, without its quadratic backtracking on text
 * with many unclosed `(`.
 */
function findParenthetical(text: string): string | null {
  for (const line of text.split(LINE_BREAK)) {
    const start = line.indexOf('(')
    const end = line.lastIndexOf(')')

    if (start !== -1 && end > start) {
      return line.slice(start, end + 1)
    }
  }

  return null
}

/**
 * Reads a yield, from a Recipe Object or typed by a person, into its
 * quantity and what the quantity counts. Text with a number and no unit
 * counts servings, as it does in `parseYields`.
 *
 * @example
 * readYield('4-6 servings') // { quantity: 4, upperQuantity: 6, kind: 'servings', unit: 'servings' }
 * readYield('2 dozen cookies') // { quantity: 24, upperQuantity: null, kind: 'items', unit: 'items' }
 * readYield('9 rice balls') // { quantity: 9, upperQuantity: null, kind: null, unit: 'rice balls' }
 *
 * @param value The yield text
 * @param language The language it is written in, such as "de", which settles a
 *   number such as "1.234". Leave it out for a Recipe Object's `yields`, whose
 *   numbers are already written to be read as English
 * @returns The reading, or `null` when the text has no number we can read
 */
export function readYield(value: string, language?: string | null): YieldReading | null {
  const parts = splitYield(numbersInEnglish(value, language))

  if (!parts) {
    return null
  }

  const { quantity, upperQuantity, kind, unit } = parts

  return { quantity, upperQuantity, kind, unit }
}

/**
 * Returns a yield as text, with the units we recognize written in English:
 * "4 Portionen" is "4 servings", "4 dozen cookies" is "4 dozen", and "12
 * pezzi" is "12 items". A range keeps both ends ("4-6 servings"), and a
 * number without a unit counts servings.
 *
 * Text whose unit we don't recognize ("9 rice balls") or is a measure we have
 * no English name to write for ("750 g di crema pasticcera") is returned as
 * written, without words that only introduce the number: "Makes 6 burritos"
 * is "6 burritos". Text without a number, such as "Makes a batch", is also
 * returned as written rather than as a "0" yield, which would read as a
 * recipe that makes nothing. Whitespace is collapsed in both.
 *
 * A number that English would read differently is rewritten, so the result
 * can be read without the language: "1.200 Kekse" in German is "1200 Kekse".
 *
 * @param value The yield text from the recipe
 * @param language The language it is written in, such as "de", which settles a
 *   number such as "1.234". Without one it is read as English
 * @returns The number of servings, items, dozen, batches, etc.
 */
export function parseYields(value: string, language?: string | null): string {
  const englishValue = numbersInEnglish(value, language)
  // Collapsed inline rather than with `normalizeString`: importing
  // `./parsing` would pull the duration parser into the `utils` entry.
  const writtenText = englishValue.replace(/\s+/g, ' ').trim()

  if (!writtenText) {
    throw new Error('Yield text is required')
  }

  const parts = splitYield(englishValue)

  if (!parts?.names) {
    return removeLeadIn(writtenText)
  }

  const text = `${parts.amount} ${nameFor(parts.names, parts)}`
  // Kept so that "5 cups (about 120 to 160 crackers)" stays intact.
  const remark = parts.keepsRemark && findParenthetical(englishValue.replace(OPTIONAL_PLURAL, ''))

  return remark ? `${text} ${remark}` : text
}

/** Options for `scaleYield`. */
export interface ScaleYieldOptions {
  /**
   * Round to whole servings and items, and never below 1, since nobody makes
   * 33.14 cookies. Measures such as cups keep their fractions.
   * @default false
   */
  wholeNumbers?: boolean
  /**
   * The language the yield is written in, such as "de", which settles a number
   * such as "1.234". Leave it out for a Recipe Object's `yields`, whose
   * numbers are already written to be read as English.
   */
  language?: string | null
}

/**
 * Multiplies the quantity in a yield and writes it as `parseYields` would,
 * for showing the yield of a scaled recipe. Both ends of a range are scaled.
 *
 * A remark with a number, such as "(about 120 crackers)", is dropped, since
 * it would no longer be true. When the unit isn't recognized its words are
 * kept as written, so "1 cocktail" becomes "2 cocktail".
 *
 * @example
 * scaleYield('28-32 cookies', 2) // '56-64 cookies'
 * scaleYield('1 loaf', 2) // '2 loaves'
 * scaleYield('1 1/2 cups', 2) // '3 cups'
 * scaleYield('9 large or 16 small brownies', 2) // null
 * scaleYield('28-32 cookies', 29 / 28, { wholeNumbers: true }) // '29-33 cookies'
 *
 * @param value The yield text
 * @param factor What to multiply by, such as `2` or `0.5`
 * @param options See {@link ScaleYieldOptions}
 * @returns The scaled yield, or `null` when the text has no number we can
 *   read or has others that might need scaling too
 * @throws {RangeError} When the factor is not a positive number
 */
export function scaleYield(
  value: string,
  factor: number,
  { wholeNumbers = false, language }: ScaleYieldOptions = {},
): string | null {
  if (!Number.isFinite(factor) || factor <= 0) {
    throw new RangeError(`Scale factor must be a positive number: ${factor}`)
  }

  const parts = splitYield(numbersInEnglish(value, language))

  // Without unit words there is another number, which might need scaling too.
  if (!parts?.unit) {
    return null
  }

  if (factor === 1) {
    return parseYields(value, language)
  }

  const isRounded = wholeNumbers && parts.kind !== 'measure'
  const ends = [parts.quantity, parts.upperQuantity]
    .filter((end) => end !== null)
    .map((end) => (isRounded ? Math.max(1, Math.round(end * factor)) : end * factor))
  // 29 cookies are not a whole number of dozens, so they are written as items.
  const isRegrouped = isRounded && ends.some((end) => end % parts.countedBy !== 0)
  const countedBy = isRegrouped ? 1 : parts.countedBy
  const names = isRegrouped ? ITEM_NAMES : parts.names

  const isDecimal = /[.,]/.test(parts.amount)
  const amounts = new Set(ends.map((end) => formatAmount(end / countedBy, isDecimal)))
  const amount = [...amounts].join('-')

  if (!names) {
    return removeLeadIn(
      `${parts.before}${amount}${removeNumberedRemarks(parts.after)}`.replace(/\s+/g, ' ').trim(),
    )
  }

  const quantity = (ends[0] ?? 0) / countedBy
  const text = `${amount} ${nameFor(names, { quantity, upperQuantity: amounts.size > 1 ? quantity : null })}`
  const remark = parts.keepsRemark && findParenthetical(value.replace(OPTIONAL_PLURAL, ''))

  return remark && !/\d/.test(remark) ? `${text} ${remark}` : text
}
