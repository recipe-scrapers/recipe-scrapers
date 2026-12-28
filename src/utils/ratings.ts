import type { Rating } from '@/types/recipe.interface'

import { isNumber } from '.'

/** The whole number a rating text starts with, as in "1,234", "1.234" or "1 234 ratings". */
const LEADING_COUNT = /^(?:[1-9]\d{0,2}([.,'\u2019\s])\d{3}(?!\d)(?:\1\d{3}(?!\d))*|\d+)/

/**
 * Reads a published average, such as "4.7" or "4,7". An average is never in
 * the thousands, so "4.667" has three decimals in every language.
 *
 * @returns The average, or `NaN` when the text doesn't start with a number
 */
export const parseAverage = (text: string): number =>
  Number.parseFloat(text.trim().replace(/^(\d*),(?=\d)/, '$1.'))

/**
 * Reads a published number of ratings, such as "1,234" or "1.234". A count is
 * never a fraction, so both are 1234 in every language.
 *
 * @returns The count, or `NaN` when the text doesn't start with a number
 */
export const parseCount = (text: string): number =>
  Number.parseInt(LEADING_COUNT.exec(text.trim())?.[0].replace(/\D/g, '') ?? '', 10)

/**
 * Builds a Recipe Page's Rating from the average and count it publishes.
 *
 * - No average, or an average of 0, is no rating: `null`.
 * - An average published with a count of 0 is a placeholder (no one rated
 *   the recipe), so it is `null` too.
 * - A count that is missing or not a positive number is `null`: the average
 *   is kept without one.
 *
 * @param value The published average, on a scale of 0 to 5
 * @param count The published number of ratings behind it
 */
export function createRating(
  value: number | null | undefined,
  count: number | null | undefined,
): Rating | null {
  if (!isNumber(value) || !(value > 0) || count === 0) return null

  return { value, count: isNumber(count) && count > 0 ? count : null }
}
