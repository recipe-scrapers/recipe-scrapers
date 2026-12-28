import type { StandardSchemaV1 } from '@standard-schema/spec'
import * as cheerio from 'cheerio/slim'

import type { ExtractorPlugin } from './abstract-extractor-plugin'
import type { PostProcessorPlugin } from './abstract-postprocessor-plugin'
import {
  ExtractionFailedException,
  ExtractionRuntimeException,
  ExtractorNotFoundException,
  NotImplementedException,
  ValidationException,
} from './exceptions'
import { PluginManager } from './plugin-manager'
import { HtmlStripperPlugin } from './plugins/html-stripper.processor'
import { IngredientParserPlugin } from './plugins/ingredient-parser.processor'
import { OpenGraphPlugin } from './plugins/opengraph.extractor'
import { SchemaOrgJsonLdParseException, SchemaOrgPlugin } from './plugins/schema-org.extractor'
import { StepLabelPlugin } from './plugins/step-label.processor'
import { WprmEquipmentPlugin } from './plugins/wprm-equipment.extractor'
import { RecipeExtractor } from './recipe-extractor'
import { fillTotalTime, hasConsistentTimes, INCONSISTENT_TIMES_ISSUE } from './recipe-rules'
import { createSafeParseFailure } from './safe-parse-result'
import {
  isStandardSchemaV1,
  type SafeParseResult,
  safeParseWithStandardSchema,
} from './schema-adapter'
import type { IngredientParserOptions } from './types/ingredient-parser.interface'
import type { RecipeEvidence, RecipeEvidenceReason } from './types/recipe-evidence.interface'
import type {
  FallbackField,
  RecipeResult,
  RecipeSafeParseResult,
} from './types/recipe-result.interface'
import type { RecipeData, RecipeFields, RecipeObject } from './types/recipe.interface'
import type { ScraperOptions } from './types/scraper.interface'
import { isPlainObject, isString } from './utils'
import { extractWprmNotes } from './utils/extract-wprm-notes'
import { type IngredientGroupStructure, recoverIngredientGroups } from './utils/ingredients'
import { type InstructionStructure, readPageInstructions } from './utils/instructions'
import { languageTag } from './utils/parsing'
import { reconcileRecipeTimes, type RecipeTimes } from './utils/times'

/** Every field a `fallback*` option can fill, in the order they are reported. */
const FALLBACK_FIELDS: readonly FallbackField[] = [
  'author',
  'description',
  'image',
  'language',
  'yields',
]

export type RecipeFieldExtractor<Key extends keyof RecipeFields> = (
  prevValue: RecipeFields[Key] | undefined,
) => RecipeFields[Key] | Promise<RecipeFields[Key]>

export type ScraperExtractors = {
  [Key in keyof RecipeFields]?: RecipeFieldExtractor<Key>
}

/**
 * @typeParam Options - The caller's options, which decide the type `parse()`
 * and `safeParse()` return. `getScraper` infers it; Scrapers leave it out.
 */
export abstract class AbstractScraper<Options extends ScraperOptions = ScraperOptions> {
  protected readonly pluginManager: PluginManager
  protected readonly recipeExtractor: RecipeExtractor
  readonly #schemaOrgPlugin: SchemaOrgPlugin
  readonly #hasExtraExtractors: boolean
  readonly #filledByFallback = new Set<FallbackField>()
  #recipeEvidencePromise: Promise<RecipeEvidence> | null = null
  private validationSchema: StandardSchemaV1<unknown, RecipeResult<Options>> | null = null

  public readonly $: cheerio.CheerioAPI
  public recipeData: RecipeData | null = null

  constructor(
    protected readonly html: string,
    protected readonly url: string,
    protected readonly options: ScraperOptions = {},
  ) {
    const { extraExtractors = [], extraPostProcessors = [], parseIngredients = false } = options

    this.$ = cheerio.load(html)
    this.#schemaOrgPlugin = new SchemaOrgPlugin(this.$)
    this.#hasExtraExtractors = extraExtractors.length > 0

    const baseExtractors: ExtractorPlugin[] = [
      new OpenGraphPlugin(this.$),
      this.#schemaOrgPlugin,
      new WprmEquipmentPlugin(this.$),
    ]

    const basePostProcessors: PostProcessorPlugin[] = [
      new HtmlStripperPlugin(),
      new StepLabelPlugin(),
    ]

    // Add ingredient parser if enabled
    if (parseIngredients) {
      const parserOptions: IngredientParserOptions = isPlainObject(parseIngredients)
        ? parseIngredients
        : {}
      basePostProcessors.push(new IngredientParserPlugin(parserOptions))
    }

    this.pluginManager = new PluginManager(
      baseExtractors,
      basePostProcessors,
      extraExtractors,
      extraPostProcessors,
    )

    this.recipeExtractor = new RecipeExtractor(this.pluginManager.getExtractors())
  }

  /**
   * Site-specific extractors (implemented by subclasses)
   * Each extractor is a function that takes the previous value
   * returned by the extractor chain (if any) and returns the field value.
   */
  protected readonly extractors: ScraperExtractors = {}

  /**
   * Recipe Page structure used to restore Ingredient Groups from Structured
   * Data ingredients. Ignored when the subclass defines its own ingredients
   * extractor; call `recoverIngredientGroups` from that extractor instead.
   */
  protected readonly ingredientGroupStructure?: IngredientGroupStructure

  /**
   * Recipe Page markup to read steps and Instruction Groups from, for Hosts
   * whose Structured Data steps are missing, joined, or incomplete. Ignored
   * when the subclass defines its own instructions extractor.
   */
  protected readonly instructionStructure?: InstructionStructure

  #siteExtractors: ScraperExtractors | null = null
  #readingLanguage: string | null | undefined

  /**
   * Site-specific extractors, including Ingredient Group recovery and page
   * instructions when the subclass declares an `ingredientGroupStructure` or
   * `instructionStructure`.
   */
  get #resolvedExtractors(): ScraperExtractors {
    if (this.#siteExtractors) {
      return this.#siteExtractors
    }

    const extractors: ScraperExtractors = { ...this.extractors }
    const { ingredientGroupStructure: ingredientStructure, instructionStructure } = this

    if (ingredientStructure && !this.extractors.ingredients) {
      extractors.ingredients = (prevValue) =>
        recoverIngredientGroups(this.$, prevValue, ingredientStructure)
    }

    if (instructionStructure && !this.extractors.instructions) {
      extractors.instructions = (prevValue) =>
        readPageInstructions(this.$, prevValue, instructionStructure)
    }

    this.#siteExtractors = extractors

    return this.#siteExtractors
  }

  /**
   * The language that settles text with more than one meaning, resolved once
   * per page. It is the same as `language()`, but `null` when that fails:
   * `scrape()` reports the failure with the `language` field.
   */
  #resolveReadingLanguage(): string | null {
    if (this.#readingLanguage === undefined) {
      try {
        this.#readingLanguage = this.language()
      } catch {
        this.#readingLanguage = null
      }
    }

    return this.#readingLanguage
  }

  /**
   * Main extraction method - tries site-specific first, then plugins,
   * then applies post-processing.
   */
  public async extract<Key extends keyof RecipeFields>(field: Key): Promise<RecipeFields[Key]> {
    // 1. Extract the raw value
    const language = this.#resolveReadingLanguage()
    let value = await this.recipeExtractor.extract(field, this.#resolvedExtractors[field], language)

    // 2. Apply post-processors
    for (const processor of this.pluginManager.getPostProcessors()) {
      value = await processor.process(field, value, language)
    }

    return value
  }

  /**
   * Static method to get the host of the scraper.
   * This should be implemented by subclasses to return the specific host.
   */
  static host(): string {
    throw new NotImplementedException('host')
  }

  /**
   * Returns the host value stored in the final recipe data.
   * Subclasses can override when host must be derived from instance context.
   */
  protected getHost(): string {
    // oxlint-disable-next-line typescript/consistent-type-assertions -- `this.constructor` is typed as Function, but every instance is built by an AbstractScraper subclass.
    const instance = this.constructor as typeof AbstractScraper
    return instance.host()
  }

  /*****************************************************************************
   * Default implementations for common fields that can be overridden
   * by subclasses.
   ****************************************************************************/

  canonicalUrl(): RecipeFields['canonicalUrl'] {
    const canonicalLink = this.$('link[rel="canonical"]').attr('href')

    const base = new URL(this.url.startsWith('http') ? this.url : `https://${this.url}`)

    return canonicalLink ? new URL(canonicalLink, base).href : base.href
  }

  /**
   * The language the Recipe Page declares: its `<html lang>`, its
   * `content-language` meta tag, or its Structured Data `inLanguage`, in that
   * order, skipping any that isn't shaped like a language tag. When it
   * declares none, the caller's `fallbackLanguage`, or `null`.
   *
   * @throws {ExtractorNotFoundException} If a blank `fallbackLanguage` is needed
   */
  language(): RecipeFields['language'] {
    const langAttr = languageTag(this.$('html').attr('lang'))

    if (langAttr) {
      return langAttr
    }

    // Deprecated: check for a meta http-equiv header
    // See: https://www.w3.org/International/questions/qa-http-and-lang
    const metaLang = languageTag(
      this.$('meta[http-equiv="content-language"]').attr('content')?.split(',')[0],
    )

    if (metaLang) {
      return metaLang
    }

    try {
      return this.#schemaOrgPlugin.language()
    } catch (error) {
      if (!(error instanceof ExtractionFailedException)) throw error
    }

    return this.fallbackText('language', this.options.fallbackLanguage)
  }

  links(): RecipeFields['links'] {
    if (!this.options.linksEnabled) return undefined

    return this.$('a[href]')
      .map((_, el) => {
        const href = this.$(el).attr('href')
        if (!href?.startsWith('http')) return null
        return { href, text: this.$(el).text().trim() }
      })
      .get()
      .filter(Boolean)
  }

  protected notes(): RecipeData['notes'] {
    return extractWprmNotes(this.$)
  }

  /**
   * Inspect evidence of recipe content without requiring a complete recipe.
   * The first result is cached for the lifetime of this scraper instance.
   */
  public inspectRecipeEvidence(): Promise<RecipeEvidence> {
    this.#recipeEvidencePromise ??= this.#createRecipeEvidence()
    return this.#recipeEvidencePromise
  }

  async #createRecipeEvidence(): Promise<RecipeEvidence> {
    const structuredEvidence = this.#schemaOrgPlugin.inspectRecipeEvidence()
    const siteExtractors = this.#resolvedExtractors
    const hasSiteEvidenceExtractors = Boolean(
      siteExtractors.ingredients || siteExtractors.instructions,
    )

    if (!hasSiteEvidenceExtractors && !this.#hasExtraExtractors) {
      return structuredEvidence
    }

    const ingredients = await this.#inspectEvidenceField('ingredients')
    const instructions = await this.#inspectEvidenceField('instructions')
    const signals = {
      structuredRecipeFound: structuredEvidence.structuredRecipeFound,
      ingredientsFound: ingredients.found,
      instructionsFound: instructions.found,
    }

    if (ingredients.found && instructions.found) {
      return { status: 'detected', ...signals }
    }

    const reasonSet = new Set<RecipeEvidenceReason>(
      structuredEvidence.status === 'uncertain' ? structuredEvidence.reasons : [],
    )

    if (signals.structuredRecipeFound || signals.ingredientsFound || signals.instructionsFound) {
      reasonSet.add('partial-evidence')
    }

    if (ingredients.runtimeFailure || instructions.runtimeFailure) {
      reasonSet.add('extractor-runtime-failure')
    }

    const orderedReasons: readonly RecipeEvidenceReason[] = [
      'partial-evidence',
      'malformed-structured-data',
      'extractor-runtime-failure',
    ]
    const reasons = orderedReasons.filter((reason) => reasonSet.has(reason))

    return reasons.length > 0
      ? { status: 'uncertain', ...signals, reasons }
      : { status: 'not-detected', ...signals }
  }

  async #inspectEvidenceField(
    field: 'ingredients' | 'instructions',
  ): Promise<{ found: boolean; runtimeFailure: boolean }> {
    try {
      const value = await this.recipeExtractor.extract(
        field,
        this.#resolvedExtractors[field],
        this.#resolveReadingLanguage(),
      )
      return {
        found: value.some((group) => group.items.length > 0),
        runtimeFailure: false,
      }
    } catch (error) {
      const malformedStructuredData =
        error instanceof ExtractionRuntimeException &&
        error.extractionCause instanceof SchemaOrgJsonLdParseException

      return {
        found: false,
        runtimeFailure: !(error instanceof ExtractorNotFoundException) && !malformedStructuredData,
      }
    }
  }

  /**
   * Extracts the total, cook, and prep times, repairs published values where
   * cook plus prep is longer than the total, and fills a missing total from
   * cook plus prep.
   */
  private async extractTimes(): Promise<RecipeTimes> {
    return fillTotalTime(
      reconcileRecipeTimes({
        totalTime: await this.extract('totalTime'),
        cookTime: await this.extract('cookTime'),
        prepTime: await this.extract('prepTime'),
      }),
    )
  }

  private extractAuthor(siteName: RecipeFields['siteName']): Promise<RecipeFields['author']> {
    const { fallbackAuthor } = this.options

    return this.extractWithCallerFallback(
      'author',
      'fallbackAuthor',
      isString(fallbackAuthor) || fallbackAuthor === undefined
        ? fallbackAuthor
        : () => fallbackAuthor(siteName?.trim() ? siteName : null),
    )
  }

  private extractDescription(title: RecipeFields['title']): Promise<RecipeFields['description']> {
    const { fallbackDescription } = this.options

    return this.extractWithCallerFallback(
      'description',
      'fallbackDescription',
      isString(fallbackDescription) || fallbackDescription === undefined
        ? fallbackDescription
        : () => fallbackDescription(title),
    )
  }

  /**
   * Extracts a text field that may be an Unpublished Field, using the
   * caller's fallback when the Recipe Page publishes none. The field is
   * `null` when the page publishes none and there is no fallback, or the
   * fallback function returns `null`.
   */
  private async extractWithCallerFallback(
    field: 'author' | 'description' | 'yields',
    source: string,
    fallback: string | (() => string | null) | undefined,
  ): Promise<string | null> {
    const extracted = await this.extract(field)

    if (extracted?.trim()) {
      return extracted
    }

    let value: string | null | undefined

    try {
      value = isString(fallback) ? fallback : fallback?.()
    } catch (error) {
      throw new ExtractionRuntimeException(field, source, error)
    }

    return this.fallbackText(field, value)
  }

  /**
   * Trims a Caller Fallback and records that it filled the field. A blank one fails rather than giving `null`,
   * because a caller who passes text is promised text (see `RecipeResult`).
   */
  private fallbackText(field: FallbackField, value: string | null | undefined) {
    if (value === null || value === undefined) return null

    const text = value.trim()

    if (!text) throw new ExtractorNotFoundException(field)

    this.#filledByFallback.add(field)
    return text
  }

  /**
   * Extracts a required text field, using a consumer-provided fallback when
   * extraction ends with `extractor_not_found` or returns a blank value.
   * Without a fallback, the extracted value or failure is returned unchanged.
   */
  private async extractWithFallback(
    field: 'image',
    source: string,
    fallback: string | (() => string) | undefined,
  ): Promise<string> {
    try {
      const value = await this.extract(field)

      if (value.trim() || fallback === undefined) {
        return value
      }
    } catch (error) {
      if (!(error instanceof ExtractorNotFoundException) || fallback === undefined) {
        throw error
      }
    }

    let value: string

    try {
      value = (isString(fallback) ? fallback : fallback()).trim()
    } catch (error) {
      throw new ExtractionRuntimeException(field, source, error)
    }

    if (!value) throw new ExtractorNotFoundException(field)

    this.#filledByFallback.add(field)
    return value
  }

  /**
   * Extracts the recipe and caches the data.
   */
  public async scrape(): Promise<RecipeData> {
    if (this.recipeData) {
      return this.recipeData
    }

    const notes = this.options.parseNotes ? this.notes() : undefined
    const siteName = await this.extract('siteName')
    const author = await this.extractAuthor(siteName)
    const title = await this.extract('title')
    const { cookTime, prepTime, totalTime } = await this.extractTimes()

    this.recipeData = {
      author,
      canonicalUrl: this.canonicalUrl(),
      category: await this.extract('category'),
      cookTime,
      cookingMethod: await this.extract('cookingMethod'),
      cuisine: await this.extract('cuisine'),
      description: await this.extractDescription(title),
      dietaryRestrictions: await this.extract('dietaryRestrictions'),
      equipment: await this.extract('equipment'),
      host: this.getHost(),
      image: await this.extractWithFallback('image', 'fallbackImage', this.options.fallbackImage),
      ingredients: await this.extract('ingredients'),
      instructions: await this.extract('instructions'),
      ...(notes ? { notes } : {}),
      keywords: await this.extract('keywords'),
      language: this.language(),
      links: this.links(),
      nutrients: await this.extract('nutrients'),
      prepTime,
      rating: await this.extract('rating'),
      reviews: await this.extract('reviews'),
      siteName,
      title,
      totalTime,
      yields: await this.extractWithCallerFallback(
        'yields',
        'fallbackYield',
        this.options.fallbackYield,
      ),
    }

    return this.recipeData
  }

  /**
   * Converts the scraper's data into a JSON-serializable object.
   * Note: schemaVersion is added during validation by parse() or safeParse().
   */
  public async toRecipeObject(): Promise<Omit<RecipeObject, 'schemaVersion'>> {
    const {
      category,
      cuisine,
      dietaryRestrictions,
      equipment,
      keywords,
      nutrients,
      reviews,
      ...rest
    } = await this.scrape()

    return {
      ...rest,
      category: Array.from(category),
      cuisine: Array.from(cuisine),
      dietaryRestrictions: Array.from(dietaryRestrictions),
      equipment: Array.from(equipment),
      keywords: Array.from(keywords),
      nutrients: Object.fromEntries(nutrients),
      reviews: Object.fromEntries(reviews),
    }
  }

  /**
   * Get the default schema used for validation: the Zod Recipe Object schema,
   * loaded on first use so that callers who pass their own never load Zod.
   * Subclasses can override this method to customize the default schema.
   * For custom validation schemas, pass `schema` in options.
   */
  protected async getSchema(): Promise<StandardSchemaV1<unknown, RecipeObject>> {
    return (await import('./schemas/recipe.schema')).RecipeObjectSchema
  }

  /**
   * Resolve the Standard Schema used for validation.
   *
   * Resolution order:
   * 1) `options.schema`
   * 2) default schema from `getSchema()`
   */
  protected async getValidationSchema(): Promise<StandardSchemaV1<unknown, RecipeResult<Options>>> {
    if (this.validationSchema) {
      return this.validationSchema
    }

    const schema = this.options.schema ?? (await this.getSchema())

    // `RecipeResult` describes this schema's output: a caller's schema by its own
    // type, and the default one by the fallbacks that `scrape()` has applied.
    if (!isStandardSchemaV1<RecipeResult<Options>>(schema)) {
      throw new Error('Validation schema must be Standard Schema v1 compatible.')
    }

    this.validationSchema = schema
    return this.validationSchema
  }

  /**
   * Validates an extracted recipe, and checks the rule that spans fields after
   * any schema accepts it. The default schema has its own copy of that rule, so
   * it fails first and the issue is reported once.
   */
  async #validate(
    schema: StandardSchemaV1<unknown, RecipeResult<Options>>,
  ): Promise<SafeParseResult<RecipeResult<Options>>> {
    const result = await safeParseWithStandardSchema(schema, await this.toRecipeObject())

    return !result.success || hasConsistentTimes(result.data)
      ? result
      : createSafeParseFailure({ type: 'validation', issues: [INCONSISTENT_TIMES_ISSUE] })
  }

  /**
   * Extract and validate recipe data.
   * Throws ValidationException if validation fails.
   *
   * @returns Validated recipe object
   * @throws {ValidationException} If validation fails
   */
  async parse(): Promise<RecipeResult<Options>> {
    const result = await this.#validate(await this.getValidationSchema())

    if (!result.success) {
      throw new ValidationException(result.error.issues, result.error.cause)
    }

    return result.data
  }

  /**
   * Extract and validate recipe data, returning a result object instead of
   * throwing when the Recipe Page fails extraction or validation. A schema
   * that can't be loaded or isn't a Standard Schema still throws: that is a
   * setup error, not a failure of the page.
   *
   * @returns Result object with either the data, and the fields a fallback
   * filled, or the error
   */
  async safeParse(): Promise<RecipeSafeParseResult<RecipeResult<Options>>> {
    const schema = await this.getValidationSchema()

    try {
      const result = await this.#validate(schema)

      if (!result.success) return result

      return {
        ...result,
        filledByFallback: FALLBACK_FIELDS.filter((field) => this.#filledByFallback.has(field)),
      }
    } catch (error) {
      return createSafeParseFailure({ type: 'extraction', error })
    }
  }
}
