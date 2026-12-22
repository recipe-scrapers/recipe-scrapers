/*******************************************************************************
 * Rules that span Recipe Fields, defined without a validation library so they
 * hold whichever schema validates the Recipe Object. The Zod schemas apply them
 * through `applyRecipeValidations`.
 ******************************************************************************/
import type { StandardSchemaV1 } from '@standard-schema/spec'

import { isNumber } from './utils'
import type { RecipeTimes } from './utils/times'

/** The issue reported when a recipe's times are inconsistent. */
export const INCONSISTENT_TIMES_ISSUE = {
  message: 'Total time should be at least the sum of cook time and prep time',
  path: ['totalTime'],
} satisfies StandardSchemaV1.Issue

/**
 * Fills a missing total time with cook time plus prep time, when both are
 * known. Returns a copy when it fills, otherwise the same object.
 *
 * @param recipe - An object with total, cook and prep times
 */
export function fillTotalTime<T extends RecipeTimes>(recipe: T): T {
  const { totalTime, cookTime, prepTime } = recipe

  return totalTime || !isNumber(cookTime) || !isNumber(prepTime)
    ? recipe
    : { ...recipe, totalTime: cookTime + prepTime }
}

/**
 * Whether the total time is at least cook time plus prep time. Times that
 * aren't all known are consistent.
 *
 * @param recipe - An object with total, cook and prep times
 */
export function hasConsistentTimes({ totalTime, cookTime, prepTime }: RecipeTimes): boolean {
  return (
    !isNumber(totalTime) ||
    !isNumber(cookTime) ||
    !isNumber(prepTime) ||
    totalTime >= cookTime + prepTime
  )
}
