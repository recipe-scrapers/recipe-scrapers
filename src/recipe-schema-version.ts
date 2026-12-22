/**
 * Current schema version for recipe objects.
 * Increment this when making breaking changes to the Recipe Object.
 *
 * Version history:
 * - 1.0.0: Initial schema version
 * - 2.0.0: `author`, `description`, `yields`, `ratings` and `ratingsCount`
 *   are `null` when the Recipe Page does not publish them
 */
export const RECIPE_SCHEMA_VERSION = '2.0.0' as const
