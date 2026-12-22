import { DefaultSchemaUnavailableException } from './exceptions'
import type { RecipeValidationSchema } from './types/scraper.interface'

interface DefaultSchemaModule {
  RecipeObjectSchema: RecipeValidationSchema
}

/**
 * Module-not-found messages: Node and Bun ("Cannot find package"), bundlers
 * ("Cannot find module"), Chrome ("Failed to resolve module specifier"),
 * Firefox ("was a bare specifier") and Safari ("does not resolve to a valid URL").
 */
const MODULE_NOT_FOUND =
  /cannot find (?:module|package)|failed to resolve module specifier|bare specifier|does not resolve/i

/** "zod" in straight, back or curly quotes, as the messages above quote it. */
const QUOTED_ZOD = /["'`\u2018\u201c]zod["'`\u2019\u201d]/

/** A module-not-found error for the `zod` package. */
function isMissingZod(error: unknown): boolean {
  return (
    error instanceof Error && MODULE_NOT_FOUND.test(error.message) && QUOTED_ZOD.test(error.message)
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
): Promise<RecipeValidationSchema> {
  try {
    return (await importSchema()).RecipeObjectSchema
  } catch (error) {
    if (isMissingZod(error)) {
      throw new DefaultSchemaUnavailableException(error)
    }

    throw error
  }
}
