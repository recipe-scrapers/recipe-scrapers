/**
 * The schema version of the Recipe Objects this library writes.
 *
 * Policy: the version is an integer, incremented on every change to the
 * Recipe Object's shape. A reader accepts every version up to its own,
 * upgrading older records (`upgradeRecipeObject`), and rejects newer ones:
 * it never silently drops fields it doesn't know, so an older app can't
 * re-save a newer record and lose data.
 *
 * Version history:
 * - 1: 3.x, written as the string `'1.0.0'`
 * - 2: the 4.0.0 release candidates, written as `'2.0.0'`: `author`,
 *   `description`, `yields`, `ratings` and `ratingsCount` became nullable
 * - 3: 4.0.0: versions became integers, `ratings` and `ratingsCount` became
 *   one `rating`, and `language` became nullable
 */
export const RECIPE_SCHEMA_VERSION = 3 as const

/** Every schema version this library can read, oldest first. */
export const RECIPE_SCHEMA_VERSIONS = [1, 2, RECIPE_SCHEMA_VERSION] as const

/** A schema version this library can read. */
export type RecipeSchemaVersion = (typeof RECIPE_SCHEMA_VERSIONS)[number]

/** Versions written as semver strings before 4.0.0. */
const LEGACY_SCHEMA_VERSIONS: Readonly<Record<string, RecipeSchemaVersion>> = {
  '1.0.0': 1,
  '2.0.0': 2,
}

/**
 * The schema version a stored `schemaVersion` value names, or `null` when
 * this library can't read it: a newer version, or an unknown value.
 *
 * @param value A stored `schemaVersion`: an integer, or a pre-4.0 string
 */
export function readSchemaVersion(value: unknown): RecipeSchemaVersion | null {
  if (typeof value === 'string') return LEGACY_SCHEMA_VERSIONS[value] ?? null

  return RECIPE_SCHEMA_VERSIONS.find((version) => version === value) ?? null
}
