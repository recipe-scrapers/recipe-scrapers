import type { RecipeFields } from '@/types/recipe.interface'

export type RecipeRatings = Pick<RecipeFields, 'ratings' | 'ratingsCount'>

/**
 * Drops a rating published with a ratings count of 0. Some sites publish a
 * placeholder average that way, and the count shows no one rated the recipe.
 * The count of 0 is kept, since the page published it. A rating with no
 * published count (`null`) is kept: the average can still be real.
 *
 * @param ratings - The extracted average rating and ratings count
 * @returns Ratings where a rating is never backed by a count of 0
 */
export function reconcileRecipeRatings(ratings: RecipeRatings): RecipeRatings {
  if (ratings.ratings !== null && ratings.ratingsCount === 0) {
    return { ratings: null, ratingsCount: 0 }
  }

  return ratings
}
