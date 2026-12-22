import type { Rating } from '@/types/recipe.interface'

import { isNumber } from '.'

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
