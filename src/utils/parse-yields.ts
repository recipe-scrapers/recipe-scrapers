import { formatAmount } from './amounts'
import { OPTIONAL_PLURAL, removeLeadIn, splitYield, type YieldParts } from './yield-parts'

/**
 * What a yield's number counts: servings, items made (cookies, loaves), or a
 * measure of the result (cups, batches).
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

/** Writes an amount with the English word for what it counts. */
function writeYield(
  amount: string,
  { kind, unit }: Pick<YieldParts, 'kind' | 'unit'>,
  { quantity, upperQuantity }: Pick<YieldReading, 'quantity' | 'upperQuantity'>,
): string {
  const [singular, plural] =
    unit ?? (kind === 'items' ? ['item', 'items'] : ['serving', 'servings'])
  const isSingular = upperQuantity === null && quantity > 0 && quantity <= 1

  return `${amount} ${isSingular ? singular : plural}`
}

/**
 * Reads a yield, from a Recipe Object or typed by a person, into its
 * quantity and what the quantity counts. Text with a number and no unit
 * counts servings, as it does in `parseYields`.
 *
 * @example
 * readYield('4-6 servings') // { quantity: 4, upperQuantity: 6, kind: 'servings' }
 * readYield('2 dozen cookies') // { quantity: 24, upperQuantity: null, kind: 'items' }
 * readYield('9 rice balls') // { quantity: 9, upperQuantity: null, kind: null }
 *
 * @param value The yield text
 * @returns The reading, or `null` when the text has no number we can read
 */
export function readYield(value: string): YieldReading | null {
  const parts = splitYield(value)

  return parts && { quantity: parts.quantity, upperQuantity: parts.upperQuantity, kind: parts.kind }
}

/**
 * Returns a yield as text, with the units we recognize written in English:
 * "4 Portionen" is "4 servings", "4 dozen cookies" is "4 dozen", and "12
 * pezzi" is "12 items". A range keeps both ends ("4-6 servings"), and a
 * number without a unit counts servings.
 *
 * Text whose unit we don't recognize, such as "9 rice balls", is returned as
 * written, without words that only introduce the number: "Makes 6 burritos"
 * is "6 burritos". Text without a number, such as "Makes a batch", is also
 * returned as written rather than as a "0" yield, which would read as a
 * recipe that makes nothing. Whitespace is collapsed in both.
 *
 * @param value The yield text from the recipe
 * @returns The number of servings, items, dozen, batches, etc.
 */
export function parseYields(value: string): string {
  // Collapsed inline rather than with `normalizeString`: importing
  // `./parsing` would pull the duration parser into the `utils` entry.
  const writtenText = value.replace(/\s+/g, ' ').trim()

  if (!writtenText) {
    throw new Error('Yield text is required')
  }

  const parts = splitYield(value)

  if (!parts?.kind) {
    return removeLeadIn(writtenText)
  }

  const text = writeYield(parts.amount, parts, parts)
  // Kept so that "5 cups (about 120 to 160 crackers)" stays intact.
  const parenthetical = parts.unit && findParenthetical(value.replace(OPTIONAL_PLURAL, ''))

  return parenthetical ? `${text} ${parenthetical}` : text
}

/** Remarks in parentheses that hold a number, which may or may not scale. */
const removeNumberedRemarks = (text: string): string =>
  text.replace(/\([^()]*\)/g, (remark) => (/\d/.test(remark) ? '' : remark))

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
 *
 * @param value The yield text
 * @param factor What to multiply by, such as `2` or `0.5`
 * @returns The scaled yield, or `null` when the text has no number we can
 *   read or has others that might need scaling too
 * @throws {RangeError} When the factor is not a positive number
 */
export function scaleYield(value: string, factor: number): string | null {
  if (!Number.isFinite(factor) || factor <= 0) {
    throw new RangeError(`Scale factor must be a positive number: ${factor}`)
  }

  const parts = splitYield(value)

  if (!parts) {
    return null
  }

  if (factor === 1) {
    return parseYields(value)
  }

  const scale = (quantity: number) => (quantity * factor) / parts.countedBy
  const quantity = scale(parts.quantity)
  const upperQuantity = parts.upperQuantity === null ? null : scale(parts.upperQuantity)
  const isDecimal = /[.,]/.test(parts.amount)
  const amount = [quantity, upperQuantity]
    .filter((end) => end !== null)
    .map((end) => formatAmount(end, isDecimal))
    .join('-')

  if (parts.kind) {
    const text = writeYield(amount, parts, { quantity, upperQuantity })
    const remark = parts.unit && findParenthetical(value.replace(OPTIONAL_PLURAL, ''))

    return remark && !/\d/.test(remark) ? `${text} ${remark}` : text
  }

  const after = removeNumberedRemarks(parts.after)

  // Another number, or a unit joined to this one as in "9x13" or "2-layer".
  if (/\d|^-/.test(after)) {
    return null
  }

  return removeLeadIn(`${parts.before}${amount}${after}`.replace(/\s+/g, ' ').trim())
}
