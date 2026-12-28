import type { StandardSchemaV1 } from '@standard-schema/spec'

import type { ExtractorPlugin } from '@/abstract-extractor-plugin'
import type { PostProcessorPlugin } from '@/abstract-postprocessor-plugin'

import type { IngredientParserOptions } from './ingredient-parser.interface'
import type { RecipeFields, RecipeObject } from './recipe.interface'

export interface ScraperOptions {
  /**
   * Additional extractors to be used by the scraper.
   * These extractors will be added to the default set of extractors.
   * Extractors are applied according to their priority.
   * Higher priority extractors will run first.
   * @default []
   */
  extraExtractors?: ExtractorPlugin[]
  /**
   * Additional post-processors to be used by the scraper.
   * These post-processors will be added to the default set of post-processors.
   * Post-processors are applied after all extractors have run.
   * Post-processors are also applied according to their priority.
   * Higher priority post-processors will run first.
   * @default []
   */
  extraPostProcessors?: PostProcessorPlugin[]
  /**
   * Value to use when the Recipe Page credits no author. A function receives
   * the extracted website name, or `null` when unavailable; pass
   * `(siteName) => siteName` to credit the site. Extracted author values always
   * take precedence.
   *
   * When omitted, or when the function returns `null`, `author` is `null`. A
   * blank fallback that is needed fails extraction.
   */
  fallbackAuthor?: string | ((siteName: RecipeFields['siteName']) => RecipeFields['author'])
  /**
   * Value to use when the Recipe Page publishes no description.
   * A function receives the extracted recipe title.
   * Extracted description values always take precedence.
   *
   * When omitted, or when the function returns `null`, `description` is
   * `null`. A blank fallback that is needed fails extraction.
   */
  fallbackDescription?: string | ((title: RecipeFields['title']) => RecipeFields['description'])
  /**
   * Image URL to use when no extractor finds a non-empty image, such as an
   * app placeholder. Extracted image values always take precedence, and the
   * fallback must still pass image URL validation.
   *
   * When omitted, a missing image remains an extraction failure.
   */
  fallbackImage?: string
  /**
   * Value to use when the Recipe Page publishes no yield.
   * Extracted yield values always take precedence.
   *
   * When omitted, `yields` is `null`. A blank fallback that is needed fails
   * extraction.
   */
  fallbackYield?: string
  /**
   * Language to use when the Recipe Page declares none, such as `'en'`.
   * A declared language always takes precedence. It also settles how to read
   * a number such as `1.234`, which is 1234 in German, and a short ingredient
   * unit such as `EL`, a German tablespoon.
   *
   * When omitted, `language` is `null`. A blank fallback that is needed fails
   * extraction.
   */
  fallbackLanguage?: string
  /**
   * Whether link extraction is enabled.
   * @default false
   */
  linksEnabled?: boolean
  /**
   * Enable ingredient parsing using the parse-ingredient library.
   * When enabled, each ingredient item will include a `parsed` field
   * containing structured data (quantity, unit, description, etc.), read in
   * the recipe's language.
   *
   * Can be set to `true` to enable with default options, or pass
   * an options object to customize parsing behavior.
   *
   * @see https://github.com/jakeboone02/parse-ingredient
   * @default false
   *
   * @example
   * // Enable with defaults
   * { parseIngredients: true }
   *
   * @example
   * // Enable with custom options
   * { parseIngredients: { normalizeUOM: true } }
   *
   * @example
   * // Include quantity/unit pairs embedded in ingredient descriptions
   * { parseIngredients: { descriptionMeasurements: true } }
   */
  parseIngredients?: boolean | IngredientParserOptions
  /**
   * Enable recipe note parsing from supported HTML recipe blocks.
   * When enabled, recipes may include a `notes` field containing
   * grouped note items when the source markup supports it.
   *
   * @default false
   */
  parseNotes?: boolean
  /**
   * Standard Schema-compatible recipe schema.
   * Use this to validate with libraries such as Zod, Valibot, ArkType, etc.
   */
  schema?: StandardSchemaV1<unknown, RecipeObject>
}
