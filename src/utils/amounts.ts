import { RANGE_WORDS } from '@/languages/ranges'
import { wordPattern } from '@/languages/word-pattern'
import { asciiDigits } from '@/languages/writing-systems'

import { parseNumber } from './numbers'

/** Pattern source for a Unicode vulgar fraction, `¼ ½ ¾` or `⅐` through `⅞`. */
export const VULGAR_FRACTION = String.raw`[\u00bc-\u00be\u2150-\u215e]`

const VULGAR_FRACTIONS = new RegExp(VULGAR_FRACTION, 'gu')

/**
 * Rewrites vulgar fractions, the fraction slash and full-width digits as
 * ASCII, so `1½` and `1 ½` both become `1 1/2`. Only the fraction characters are decomposed;
 * NFKD on the whole string would split accented words such as "días".
 */
export function asciiAmounts(value: string): string {
  return asciiDigits(value)
    .replace(VULGAR_FRACTIONS, (fraction) => ` ${fraction.normalize('NFKD')}`)
    .replace(/\u2044/g, '/')
}

/**
 * An amount: a number that can have decimals or groups of thousands (`1.5`,
 * `1,5`, `1.234,5`), a mixed fraction (`1 1/2`, `1-1/2`), or a plain fraction
 * (`1/2`).
 */
const AMOUNT = String.raw`\d+(?:(?:[.,]\d+)+|(?:\s+|-)\d+/\d+|/\d+)?`

/** Hyphens and the dashes used for them. */
export const HYPHENS = String.raw`[-\u2010-\u2013\u2212]`

/** Hyphens, dashes and tildes that join the two ends of a range. */
export const RANGE_SIGN = String.raw`[-\u2010-\u2015\u2212\uff0d~\u301c\uff5e]`

/**
 * A pattern source for an amount or a range of two, for use inside a larger
 * pattern with the `u` flag. Its groups are `lower`, which only a range has,
 * and `amount`. A whole number, hyphen and fraction is one amount (`1-1/2`).
 */
export const AMOUNT_RANGE = String.raw`(?:(?!\d+-\d+/\d)(?<lower>${AMOUNT})\s*(?:${RANGE_SIGN}|${wordPattern(RANGE_WORDS.flat())}(?!\p{L}))\s*)?(?<amount>${AMOUNT})`

/**
 * Reads an amount matched by `AMOUNT_RANGE`. A zero denominator, or a number
 * such as `1,2,3`, gives a number that is not finite.
 */
export function parseAmount(text: string): number {
  const [last = '', whole] = text.split(/\s+|-/).toReversed()
  const [numerator = '', denominator] = last.split('/')
  const value = parseNumber(numerator) / Number(denominator ?? 1)

  return whole === undefined ? value : Number(whole) + value
}

/** Fractions cooks use, as `[value, text]`. */
const COMMON_FRACTIONS: readonly (readonly [number, string])[] = [
  [1 / 8, '1/8'],
  [1 / 4, '1/4'],
  [1 / 3, '1/3'],
  [3 / 8, '3/8'],
  [1 / 2, '1/2'],
  [5 / 8, '5/8'],
  [2 / 3, '2/3'],
  [3 / 4, '3/4'],
  [7 / 8, '7/8'],
]

/** How far a value can be from a common fraction and still be written as one. */
const FRACTION_TOLERANCE = 0.005

/**
 * Writes an amount as text that `parseAmount` reads: a whole number, a common
 * fraction such as `1 1/2`, or else a decimal with up to two places.
 *
 * @param value A positive number
 * @param isDecimal Write decimals only, to match an amount written as one
 */
export function formatAmount(value: number, isDecimal = false): string {
  const whole = Math.floor(value)
  const fraction = COMMON_FRACTIONS.find(
    ([size]) => Math.abs(value - whole - size) < FRACTION_TOLERANCE,
  )?.[1]

  if (fraction && !isDecimal) {
    return whole === 0 ? fraction : `${whole} ${fraction}`
  }

  // Two significant digits where two places would round to 0.
  return String(Number(value < 0.01 ? value.toPrecision(2) : value.toFixed(2)))
}
