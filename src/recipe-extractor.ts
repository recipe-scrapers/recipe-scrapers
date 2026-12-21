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
import { Logger, type LogLevel } from './logger'
import type { RecipeFields } from './types/recipe.interface'
import { isDefined } from './utils'

export class RecipeExtractor {
  private readonly logger: Logger

  constructor(
    private plugins: ExtractorPlugin[],
    private readonly scraperName: string,
    private readonly options: { logLevel?: LogLevel } = {},
  ) {
    this.logger = new Logger(this.getContext(), this.options.logLevel)

    // Sort plugins by priority in descending order (higher priority first)
    this.plugins.sort((a, b) => b.priority - a.priority)
  }

  private getContext(context?: string) {
    return `${this.scraperName}.${RecipeExtractor.name}${context ? `.${context}` : ''}`
  }

  async extract<Key extends keyof RecipeFields>(
    field: Key,
    extractor?: (
      prevValue: RecipeFields[Key] | undefined,
    ) => RecipeFields[Key] | Promise<RecipeFields[Key]>,
  ): Promise<RecipeFields[Key]> {
    let result: RecipeFields[Key] | undefined

    this.logger.debug(`Extracting field: ${field}`)

    // 1. Plugins in priority order
    for (const plugin of this.plugins) {
      const pluginLogger = new Logger(this.getContext(plugin.name), this.options.logLevel)
      const isSupported = plugin.supports(field)

      // Check if the plugin supports the field and if the result
      // is not already defined--since plugins are sorted by priority,
      // we only want to keep the value of the first plugin
      // that returns a value for the field.
      if (isSupported && !isDefined(result)) {
        try {
          result = await plugin.extract(field)
        } catch (err) {
          if (err instanceof ExtractionFailedException) {
            pluginLogger.verbose(err.message)
          } else {
            throw new ExtractionRuntimeException(field, `plugin "${plugin.name}"`, err)
          }
        }
      } else {
        pluginLogger.verbose(`Field is not supported: ${field}`)
      }
    }

    // 2. Site-specific extractor
    if (extractor) {
      this.logger.debug(`Using site-specific extractor for: ${field}`)
      this.logger.verbose('Current result: ', result)

      try {
        result = await extractor(result)
        this.logger.verbose(`Site result for ${field}: `, result)
      } catch (err) {
        if (err instanceof ExtractionFailedException) {
          this.logger.verbose(err.message)
        } else {
          throw new ExtractionRuntimeException(field, 'site-specific extractor', err)
        }
      }
    }

    // 3. Fallback to default values
    if (isUnpublishedValue(field, result) && isOptionalRecipeField(field)) {
      this.logger.debug(`Using default value for: ${field}`)
      // oxlint-disable-next-line typescript/consistent-type-assertions -- the defaults table `satisfies OptionalRecipeFields`, so the default for a narrowed Key is RecipeFields[Key].
      result = getOptionalRecipeFieldDefault(field) as RecipeFields[Key]
    }

    if (isDefined(result)) {
      return result
    }

    throw new ExtractorNotFoundException(field)
  }
}
