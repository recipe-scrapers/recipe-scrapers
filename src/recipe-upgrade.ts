import { RECIPE_SCHEMA_VERSION } from './recipe-schema-version'
import { isPlainObject } from './utils'

/** Every Recipe Object schema version the library can read, oldest first. */
export const RECIPE_SCHEMA_VERSIONS = ['1.0.0', RECIPE_SCHEMA_VERSION] as const

/** A Recipe Object schema version the library can read. */
export type RecipeSchemaVersion = (typeof RECIPE_SCHEMA_VERSIONS)[number]

function isKnownVersion(value: unknown): value is RecipeSchemaVersion {
  return RECIPE_SCHEMA_VERSIONS.some((version) => version === value)
}

/**
 * Upgrades a stored Recipe Object from any earlier schema version to the
 * current one, so it can be validated again; for example, records saved by
 * 3.x (schema 1.0.0). It needs no validation library: validate the result
 * with the default schema, which also applies this upgrade, or your own.
 *
 * - 1.0.0 to 2.0.0: 3.x wrote `0` for a rating or count the Recipe Page
 *   didn't publish, and before 3.6.0 it kept a published rating whose page
 *   gave no count with a count of `0` (4.6 and 0). A count of 0 becomes
 *   `null`, keeping the rating, and a rating of 0 becomes `null`.
 * - In any version, a rating of 0 means none and becomes `null`. A 2.0.0
 *   record's count of 0 is a published count and is kept.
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

  const { schemaVersion } = record

  if (schemaVersion !== undefined && !isKnownVersion(schemaVersion)) {
    return record
  }

  const upgraded: Record<string, unknown> = { ...record, schemaVersion: RECIPE_SCHEMA_VERSION }

  if (record.ratings === 0) {
    upgraded.ratings = null
  }

  // In 1.0.0 a count of 0 always meant "not published", whatever the rating.
  if (schemaVersion === '1.0.0' && record.ratingsCount === 0) {
    upgraded.ratingsCount = null
  }

  return upgraded
}
