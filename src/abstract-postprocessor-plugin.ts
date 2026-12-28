import type { RecipeFields } from './types/recipe.interface'

export abstract class PostProcessorPlugin {
  /** The name of the plugin */
  abstract name: string

  /** The priority of the plugin */
  abstract priority: number

  abstract shouldProcess(field: keyof RecipeFields): boolean

  /**
   * Changes an extracted value.
   * @param field The field the value belongs to
   * @param value The extracted value
   * @param language The language the page declares, or else the caller's
   *   `fallbackLanguage`, for text that means different things in different
   *   languages. `null` when there is neither
   * @returns The value to use
   */
  abstract process<T>(field: keyof RecipeFields, value: T, language?: string | null): T | Promise<T>
}
