import type { StandardSchemaV1 } from '@standard-schema/spec'

import { DefaultSchemaUnavailableException } from './exceptions'
import type { RecipeObject } from './types/recipe.interface'

/** The Recipe Object schema `parse()` and `safeParse()` validate with by default. */
export type RecipeSchema = StandardSchemaV1<unknown, RecipeObject>

interface DefaultSchemaModule {
  RecipeObjectSchema: RecipeSchema
}

/** A module-not-found error for the `zod` package, in Node, Bun or a bundler. */
function isMissingZod(error: unknown): boolean {
  return (
    error instanceof Error &&
    /cannot find (?:module|package)/i.test(error.message) &&
    /["'`]zod["'`]/.test(error.message)
  )
}

/**
 * Loads the default Zod Recipe Object schema on first use, so the root entry
 * has no static `zod` import and callers who pass their own `schema` never
 * need Zod installed.
 *
 * @param importSchema Loads the schema module; replaceable in tests
 * @throws {DefaultSchemaUnavailableException} When `zod` is not installed
 */
export async function loadDefaultRecipeSchema(
  importSchema: () => Promise<DefaultSchemaModule> = () => import('./schemas/recipe.schema'),
): Promise<RecipeSchema> {
  try {
    return (await importSchema()).RecipeObjectSchema
  } catch (error) {
    if (isMissingZod(error)) {
      throw new DefaultSchemaUnavailableException(error)
    }

    throw error
  }
}
