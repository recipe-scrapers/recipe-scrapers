import * as cheerio from 'cheerio/slim'

import type { ExtractorPlugin } from './abstract-extractor-plugin'
import type { PostProcessorPlugin } from './abstract-postprocessor-plugin'
import { loadDefaultRecipeSchema } from './default-schema'
import {
  ExtractionRuntimeException,
  ExtractorNotFoundException,
  NotImplementedException,
  ValidationException,
} from './exceptions'
import { Logger, LogLevel } from './logger'
import { PluginManager } from './plugin-manager'
import { HtmlStripperPlugin } from './plugins/html-stripper.processor'
import { IngredientParserPlugin } from './plugins/ingredient-parser.processor'
import { OpenGraphPlugin } from './plugins/opengraph.extractor'
import { SchemaOrgJsonLdParseException, SchemaOrgPlugin } from './plugins/schema-org.extractor'
import { StepLabelPlugin } from './plugins/step-label.processor'
import { WprmEquipmentPlugin } from './plugins/wprm-equipment.extractor'
import { RecipeExtractor } from './recipe-extractor'
import { checkRecipeRules, fillTotalTime } from './recipe-rules'
import { createSafeParseFailure } from './safe-parse-result'
import {
  isStandardSchemaV1,
  type SafeParseResult,
  safeParseWithStandardSchema,
} from './schema-adapter'
import type { IngredientParserOptions } from './types/ingredient-parser.interface'
import type { RecipeEvidence, RecipeEvidenceReason } from './types/recipe-evidence.interface'
import type { RecipeData, RecipeFields, RecipeObject } from './types/recipe.interface'
import type { RecipeValidationSchema, ScraperOptions } from './types/scraper.interface'
import { isPlainObject, isString } from './utils'
import { extractWprmNotes } from './utils/extract-wprm-notes'
import { type IngredientGroupStructure, recoverIngredientGroups } from './utils/ingredients'
import { type InstructionStructure, readPageInstructions } from './utils/instructions'
import { reconcileRecipeRatings, type RecipeRatings } from './utils/ratings'
import { reconcileRecipeTimes, type RecipeTimes } from './utils/times'

export type RecipeFieldExtractor<Key extends keyof RecipeFields> = (
  prevValue: RecipeFields[Key] | undefined,
) => RecipeFields[Key] | Promise<RecipeFields[Key]>

export type ScraperExtractors = {
  [Key in keyof RecipeFields]?: RecipeFieldExtractor<Key>
}

export abstract class AbstractScraper {
  protected readonly logger: Logger
  protected readonly pluginManager: PluginManager
  protected readonly recipeExtractor: RecipeExtractor
  readonly #schemaOrgPlugin: SchemaOrgPlugin
  readonly #hasExtraExtractors: boolean
  #recipeEvidencePromise: Promise<RecipeEvidence> | null = null
  private validationSchema: RecipeValidationSchema | null = null

  public readonly $: cheerio.CheerioAPI
  public recipeData: RecipeData | null = null

  constructor(
    protected readonly html: string,
    protected readonly url: string,
    protected readonly options: ScraperOptions = {},
  ) {
    const {
      extraExtractors = [],
      extraPostProcessors = [],
      logLevel = LogLevel.WARN,
      parseIngredients = false,
    } = options

    this.logger = new Logger(this.constructor.name, logLevel)
    this.$ = cheerio.load(html)
    this.#schemaOrgPlugin = new SchemaOrgPlugin(this.$, logLevel)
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

    this.recipeExtractor = new RecipeExtractor(
      this.pluginManager.getExtractors(),
      this.constructor.name,
      { logLevel },
    )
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
   * Main extraction method - tries site-specific first, then plugins,
   * then applies post-processing.
   */
  public async extract<Key extends keyof RecipeFields>(field: Key): Promise<RecipeFields[Key]> {
    // 1. Extract the raw value
    let value = await this.recipeExtractor.extract(field, this.#resolvedExtractors[field])

    // 2. Apply post-processors
    for (const processor of this.pluginManager.getPostProcessors()) {
      value = await processor.process(field, value)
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

  language(): RecipeFields['language'] {
    const langAttr = this.$('html').attr('lang')

    if (langAttr) {
      return langAttr
    }

    // Deprecated: check for a meta http-equiv header
    // See: https://www.w3.org/International/questions/qa-http-and-lang
    const metaLang = this.$('meta[http-equiv="content-language"]').attr('content')

    if (metaLang) {
      return metaLang.split(',')[0]
    }

    this.logger.warn('Could not determine language')

    return 'en' // Default to English if not found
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
      const value = await this.recipeExtractor.extract(field, this.#resolvedExtractors[field])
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

  private async extractYields(): Promise<RecipeFields['yields']> {
    const yields = await this.extract('yields')
    return yields ?? (this.options.fallbackYield?.trim() || null)
  }

  /**
   * Extracts the rating and ratings count, dropping a rating published with
   * a ratings count of 0.
   */
  private async extractRatings(): Promise<RecipeRatings> {
    const extracted: RecipeRatings = {
      ratings: await this.extract('ratings'),
      ratingsCount: await this.extract('ratingsCount'),
    }
    const reconciled = reconcileRecipeRatings(extracted)

    if (reconciled !== extracted) {
      this.logger.warn(`Rating ${extracted.ratings} has a ratings count of 0; ignoring it`)
    }

    return reconciled
  }

  /**
   * Extracts the total, cook, and prep times, repairs published values where
   * cook plus prep is longer than the total, and fills a missing total from
   * cook plus prep time, so `toRecipeObject()` agrees with `parse()`.
   */
  private async extractTimes(): Promise<RecipeTimes> {
    const extracted: RecipeTimes = {
      totalTime: await this.extract('totalTime'),
      cookTime: await this.extract('cookTime'),
      prepTime: await this.extract('prepTime'),
    }
    const reconciled = reconcileRecipeTimes(extracted)

    if (reconciled !== extracted) {
      this.logger.warn(
        `Cook time (${extracted.cookTime}) plus prep time (${extracted.prepTime}) exceeds total time (${extracted.totalTime}); using cook time ${reconciled.cookTime} and prep time ${reconciled.prepTime}`,
      )
    }

    return fillTotalTime(reconciled)
  }

  private extractAuthor(siteName: RecipeFields['siteName']): Promise<RecipeFields['author']> {
    const { fallbackAuthor } = this.options

    return this.extractWithCallerFallback(
      'author',
      'fallbackAuthor',
      isString(fallbackAuthor) || fallbackAuthor === undefined
        ? fallbackAuthor
        : () => fallbackAuthor(siteName),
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
   * `null` when neither the page nor the fallback provides text.
   */
  private async extractWithCallerFallback(
    field: 'author' | 'description',
    source: string,
    fallback: string | (() => string | null) | undefined,
  ): Promise<string | null> {
    const extracted = await this.extract(field)
    const value = extracted?.trim() ? extracted : null

    if (value !== null || fallback === undefined) {
      return value
    }

    try {
      return (isString(fallback) ? fallback : fallback())?.trim() || null
    } catch (error) {
      throw new ExtractionRuntimeException(field, source, error)
    }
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
    const { ratings, ratingsCount } = await this.extractRatings()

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
      ratings,
      ratingsCount,
      reviews: await this.extract('reviews'),
      siteName,
      title,
      totalTime,
      yields: await this.extractYields(),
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
   * loaded on first use from the optional `zod` peer dependency.
   * Subclasses can override this method to customize the default schema.
   * For custom validation schemas, pass `schema` in options.
   *
   * @throws {DefaultSchemaUnavailableException} When `zod` is not installed
   */
  protected getSchema(): RecipeValidationSchema | Promise<RecipeValidationSchema> {
    return loadDefaultRecipeSchema()
  }

  /**
   * Resolve the Standard Schema used for validation.
   *
   * Resolution order:
   * 1) `options.schema`
   * 2) default schema from `getSchema()`
   */
  protected async getValidationSchema(): Promise<RecipeValidationSchema> {
    if (this.validationSchema) {
      return this.validationSchema
    }

    const schema = this.options.schema ?? (await this.getSchema())

    if (!isStandardSchemaV1<RecipeObject>(schema)) {
      throw new Error('Validation schema must be Standard Schema v1 compatible.')
    }

    this.validationSchema = schema
    return this.validationSchema
  }

  /**
   * Validates an extracted Recipe Object with the schema, applying the
   * recipe-level rules with any validator: a missing total time is filled
   * before validation, and the consistency rules are checked only after the
   * schema succeeds, so a schema that already enforces them (the default Zod
   * schema) never reports the same issue twice.
   */
  private async validate(
    schema: RecipeValidationSchema,
    recipe: Omit<RecipeObject, 'schemaVersion'>,
  ): Promise<SafeParseResult<RecipeObject>> {
    const result = await safeParseWithStandardSchema(schema, fillTotalTime(recipe))

    if (!result.success) {
      return result
    }

    const issues = checkRecipeRules(result.data)

    return issues.length > 0 ? createSafeParseFailure({ type: 'validation', issues }) : result
  }

  /**
   * Extract and validate recipe data.
   *
   * @returns Validated recipe object
   * @throws {ValidationException} If validation fails
   * @throws {DefaultSchemaUnavailableException} If no `schema` option is given
   *   and the optional `zod` package is not installed
   */
  async parse(): Promise<RecipeObject> {
    const schema = await this.getValidationSchema()
    const result = await this.validate(schema, await this.toRecipeObject())

    if (!result.success) {
      throw new ValidationException(result.error.issues, result.error.cause)
    }

    return result.data
  }

  /**
   * Extract and validate recipe data, returning a result object instead of
   * throwing when the Recipe Page fails extraction or validation. A setup
   * error (a missing or incompatible validation schema) still throws, since
   * it is not a failure of the Recipe Page.
   *
   * @returns Result object with either data or error
   * @throws {DefaultSchemaUnavailableException} If no `schema` option is given
   *   and the optional `zod` package is not installed
   */
  async safeParse(): Promise<SafeParseResult<RecipeObject>> {
    const schema = await this.getValidationSchema()

    try {
      return await this.validate(schema, await this.toRecipeObject())
    } catch (error) {
      return createSafeParseFailure({ type: 'extraction', error })
    }
  }
}
