import type { ExtractorPlugin } from './abstract-extractor-plugin'
import {
  getOptionalRecipeFieldDefault,
  isOptionalRecipeField,
  isUnpublishedValue,
} from './constants'
import {
  ExtractionFailedException,
  ExtractionRuntimeException,
  ExtractorNotFoundException,
} from './exceptions'
import type { RecipeFields } from './types/recipe.interface'
import { isDefined } from './utils'

export class RecipeExtractor {
  constructor(private plugins: ExtractorPlugin[]) {
    // Sort plugins by priority in descending order (higher priority first)
    this.plugins.sort((a, b) => b.priority - a.priority)
  }

  async extract<Key extends keyof RecipeFields>(
    field: Key,
    extractor?: (
      prevValue: RecipeFields[Key] | undefined,
    ) => RecipeFields[Key] | Promise<RecipeFields[Key]>,
    language?: string | null,
  ): Promise<RecipeFields[Key]> {
    let result: RecipeFields[Key] | undefined

    // 1. Plugins in priority order
    for (const plugin of this.plugins) {
      // Check if the plugin supports the field and if the result
      // is not already defined--since plugins are sorted by priority,
      // we only want to keep the value of the first plugin
      // that returns a value for the field.
      if (plugin.supports(field) && !isDefined(result)) {
        try {
          result = await plugin.extract(field, language)
        } catch (err) {
          if (!(err instanceof ExtractionFailedException)) {
            throw new ExtractionRuntimeException(field, `plugin "${plugin.name}"`, err)
          }
        }
      }
    }

    // 2. Site-specific extractor
    if (extractor) {
      try {
        result = await extractor(result)
      } catch (err) {
        if (!(err instanceof ExtractionFailedException)) {
          throw new ExtractionRuntimeException(field, 'site-specific extractor', err)
        }
      }
    }

    // 3. Fallback to default values
    if (isUnpublishedValue(result) && isOptionalRecipeField(field)) {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- the defaults table `satisfies OptionalRecipeFields`, so the default for a narrowed Key is RecipeFields[Key].
      result = getOptionalRecipeFieldDefault(field) as RecipeFields[Key]
    }

    if (isDefined(result)) {
      return result
    }

    throw new ExtractorNotFoundException(field)
  }
}
