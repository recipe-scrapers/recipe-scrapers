import { AbstractPlugin } from './abstract-plugin'
import type { RecipeFields } from './types/recipe.interface'

export abstract class ExtractorPlugin extends AbstractPlugin {
  /** Whether this plugin can extract the given field */
  abstract supports(field: keyof RecipeFields): boolean

  /**
   * Extracts the field from the cheerio root.
   * @param field The field to extract
   * @param language The language the page declares, or else the caller's
   *   `fallbackLanguage`, for text that means different things in different
   *   languages. `null` when there is neither
   * @returns The extracted field value
   */
  abstract extract<Key extends keyof RecipeFields>(
    field: Key,
    language?: string | null,
  ): RecipeFields[Key] | Promise<RecipeFields[Key]>
}
