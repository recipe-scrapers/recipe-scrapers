import { RECIPE_SCHEMA_VERSION, readSchemaVersion } from './recipe-schema-version'
import { isPlainObject } from './utils'

export {
  RECIPE_SCHEMA_VERSIONS,
  type RecipeSchemaVersion,
  readSchemaVersion,
} from './recipe-schema-version'

/**
 * Upgrades a stored Recipe Object from any earlier schema version to the
 * current one, so it can be validated again; for example, records saved by
 * 3.x (`schemaVersion: '1.0.0'`). It needs no validation library: validate
 * the result with the default schema, which also applies this upgrade, or
 * your own. See `RECIPE_SCHEMA_VERSION` for the version policy.
 *
 * - From 1 (`'1.0.0'`): 3.x wrote `0` for a rating or count the Recipe Page
 *   didn't publish, and before 3.6.0 it kept a published rating whose page
 *   gave no count with a count of `0` (4.6 and 0). A count of 0 becomes
 *   `null`, keeping the rating, and a rating of 0 becomes `null`.
 * - In any version, a rating of 0 means none and becomes `null`. A count of
 *   0 from version 2 on is a published count and is kept.
 *
 * A record without a version is read as the current version, because
 * unvalidated 4.x output (`toRecipeObject()`) has none; reading it as 1.0.0
 * would erase its published counts of 0. Records stored from 3.x's `parse()`
 * or `safeParse()` always carry `schemaVersion: '1.0.0'`; set it on raw 3.x
 * `toRecipeObject()` output before upgrading. A record with an unknown
 * version, or a value that isn't an object, is returned unchanged for
 * validation to reject.
 *
 * @param record A stored Recipe Object of any known version
 * @returns The record as a current Recipe Object, ready to validate
 */
export function upgradeRecipeObject(record: unknown): unknown {
  if (!isPlainObject(record)) return record

  const version =
    record.schemaVersion === undefined
      ? RECIPE_SCHEMA_VERSION
      : readSchemaVersion(record.schemaVersion)

  if (version === null) return record

  const upgraded: Record<string, unknown> = { ...record, schemaVersion: RECIPE_SCHEMA_VERSION }

  if (record.ratings === 0) {
    upgraded.ratings = null
  }

  // In 1.0.0 a count of 0 always meant "not published", whatever the rating.
  if (version === 1 && record.ratingsCount === 0) {
    upgraded.ratingsCount = null
  }

  return upgraded
}
