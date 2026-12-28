import type { Rating } from '@/types/recipe.interface'

import { isNumber } from '.'
import { parseNumber } from './numbers'

/** The number a rating text starts with, as in "4,7 von 5" or "1.234 ratings". */
const LEADING_NUMBER = /^\d+(?:[.,'\u2019\s]\d{3}(?!\d))*(?:[.,]\d+)?/

function parseLeadingNumber(text: string, isGrouped: () => boolean): number {
  const number = LEADING_NUMBER.exec(text.trim())?.[0]

  return number === undefined ? Number.NaN : parseNumber(number, isGrouped)
}

/**
 * Reads a published average, such as "4.7" or "4,7". An average is never in
 * the thousands, so "4.667" has three decimals in every language.
 *
 * @returns The average, or `NaN` when the text doesn't start with a number
 */
export const parseAverage = (text: string): number => parseLeadingNumber(text, () => false)

/**
 * Reads a published number of ratings, such as "1,234" or "1.234". A count is
 * never a fraction, so both are 1234 in every language.
 *
 * @returns The count, or `NaN` when the text doesn't start with a number
 */
export const parseCount = (text: string): number => Math.floor(parseLeadingNumber(text, () => true))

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
