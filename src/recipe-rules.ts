import type { StandardSchemaV1 } from '@standard-schema/spec'

import type { RecipeObject } from './types/recipe.interface'
import { isNull } from './utils'

/**
 * Recipe-level rules that span fields, defined once with no dependency on a
 * validation library. `parse()` and `safeParse()` apply them around whatever
 * schema validates the Recipe Object, and the Zod schema's
 * `applyRecipeValidations` wraps them, so they hold with any validator.
 */

type RecipeTimeFields = Pick<RecipeObject, 'totalTime' | 'cookTime' | 'prepTime'>

type RecipeRuleFields = RecipeTimeFields & Pick<RecipeObject, 'ratings' | 'ratingsCount'>

/** A cross-field consistency rule and the issue reported when it fails. */
interface RecipeRule {
  message: string
  path: [keyof RecipeObject]
  isSatisfied(recipe: RecipeRuleFields): boolean
}

/** The consistency rules, in the order their issues are reported. */
export const RECIPE_RULES: readonly RecipeRule[] = [
  {
    message: 'Total time should be at least the sum of cook time and prep time',
    path: ['totalTime'],
    isSatisfied: ({ totalTime, cookTime, prepTime }) =>
      isNull(totalTime) || isNull(cookTime) || isNull(prepTime) || totalTime >= cookTime + prepTime,
  },
  {
    // A rating published with a count of 0 is a placeholder; a rating with
    // no published count (null) is kept.
    message: 'Ratings must be null when the ratings count is 0',
    path: ['ratings'],
    isSatisfied: ({ ratings, ratingsCount }) => isNull(ratings) || ratingsCount !== 0,
  },
]

/**
 * Fills a missing total time with cook time plus prep time, when both are
 * known. Returns a copy when it fills, otherwise the recipe unchanged, so
 * applying it twice gives the same result.
 *
 * @param recipe A recipe with total, cook and prep times
 */
export function fillTotalTime<T extends RecipeTimeFields>(recipe: T): T {
  const { totalTime, cookTime, prepTime } = recipe

  if (totalTime || isNull(cookTime) || isNull(prepTime)) {
    return recipe
  }

  return { ...recipe, totalTime: cookTime + prepTime }
}

/**
 * Checks the cross-field consistency rules.
 *
 * @param recipe A recipe with times and ratings
 * @returns One issue per failed rule, in the Standard Schema issue shape
 */
export function checkRecipeRules(recipe: RecipeRuleFields): StandardSchemaV1.Issue[] {
  return RECIPE_RULES.filter((rule) => !rule.isSatisfied(recipe)).map(({ message, path }) => ({
    message,
    path,
  }))
}
