import { OPTIONAL_PLURAL, removeLeadIn, splitYield, type YieldParts } from './yield-parts'

/**
 * What a yield's number counts: servings, items made (cookies, loaves), or a
 * measure of the result (cups, batches).
 */
export type YieldKind = 'servings' | 'items' | 'measure'

/** The quantity in a yield and what it counts. */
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
