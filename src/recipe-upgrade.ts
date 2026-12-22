import {
  RECIPE_SCHEMA_VERSION,
  type RecipeSchemaVersion,
  readSchemaVersion,
} from './recipe-schema-version'
import type { Rating } from './types/recipe.interface'
import { isNumber, isPlainObject } from './utils'
import { createRating } from './utils/ratings'

/** The last version that stored the rating as separate `ratings` and `ratingsCount`. */
const LAST_SPLIT_RATING_VERSION = 2

/**
 * The `rating` a version 1 or 2 record's separate `ratings` and
 * `ratingsCount` stand for. Both versions wrote `0` for a rating the page
 * didn't publish, and 3.x before 3.6.0 kept a rating whose page gave no
 * count with a count of `0` (4.6 and 0), so a count of 0 is no count.
 */
function legacyRating(ratings: unknown, ratingsCount: unknown): Rating | null {
  // Unlike a published count of 0, which createRating reads as a placeholder.
  const count = isNumber(ratingsCount) && ratingsCount !== 0 ? ratingsCount : null

  return createRating(isNumber(ratings) ? ratings : null, count)
}

/**
 * The schema version a stored record was written with, or `null` when this
 * library can't read it. A record without one is current, unless it still has
 * the split rating fields, as raw 3.x `toRecipeObject()` output does.
 */
function recordVersion(record: Record<string, unknown>): RecipeSchemaVersion | null {
  if (record.schemaVersion !== undefined) return readSchemaVersion(record.schemaVersion)

  return 'ratings' in record || 'ratingsCount' in record
    ? LAST_SPLIT_RATING_VERSION
    : RECIPE_SCHEMA_VERSION
}

/**
 * Upgrades a stored Recipe Object from any earlier schema version to the
 * current one, so it can be validated again; for example, records saved by
 * 3.x (`schemaVersion: '1.0.0'`) or the 4.0.0 release candidates (`'2.0.0'`).
 * It needs no validation library: validate the result with the default
 * schema, which also applies this upgrade, or your own. See
 * `RECIPE_SCHEMA_VERSION` for the version policy.
 *
 * - From 1 and 2: the separate `ratings` and `ratingsCount` become one
 *   `rating`. A rating of 0 is no rating (`null`), and a count of 0 is no
 *   count, keeping the rating: `4.6` / `0` becomes `{ value: 4.6, count: null }`.
 *
 * A record without a version is read as the current version, unless it still
 * has the old `ratings` or `ratingsCount` fields, as raw 3.x
 * `toRecipeObject()` output does. A record with an unknown version, or a
 * value that isn't an object, is returned unchanged for validation to reject.
 *
 * @param record A stored Recipe Object of any known version
 * @returns The record as a current Recipe Object, ready to validate
 */
export function upgradeRecipeObject(record: unknown): unknown {
  if (!isPlainObject(record)) return record

  const version = recordVersion(record)

  if (version === null) return record

  if (version >= RECIPE_SCHEMA_VERSION) {
    return { ...record, schemaVersion: RECIPE_SCHEMA_VERSION }
  }

  // Versions up to LAST_SPLIT_RATING_VERSION stored the rating as two fields.
  const { ratings, ratingsCount, ...rest } = record

  return {
    ...rest,
    schemaVersion: RECIPE_SCHEMA_VERSION,
    rating: legacyRating(ratings, ratingsCount),
  }
}
