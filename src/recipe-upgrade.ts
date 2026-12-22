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
 * - 1.0.0 to 2.0.0: 3.x wrote a rating and count of `0` when a Recipe Page
 *   published none. A rating of 0 becomes `null`, and so does a count of 0
 *   alongside it. A current record's published count of 0 with no rating is
 *   kept.
 *
 * A record without a version is read as one of the known versions. A record
 * with an unknown version, or a value that isn't an object, is returned
 * unchanged for validation to reject.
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
    if (record.ratingsCount === 0) upgraded.ratingsCount = null
  }

  return upgraded
}
