import type { CheerioAPI } from 'cheerio'
import type { AggregateRating } from 'schema-dts'

import { ExtractorPlugin } from '@/abstract-extractor-plugin'
import { ExtractionFailedException, UnsupportedFieldException } from '@/exceptions'
import { LIST_COMMA, TRAILING_COLON } from '@/languages/writing-systems'
import type { RecipeEvidence, RecipeEvidenceReason } from '@/types/recipe-evidence.interface'
import type { RecipeFields } from '@/types/recipe.interface'
import { isFunction, isNumber, isPlainObject, isString, resolveErrorMessage } from '@/utils'
import { decodeEntities } from '@/utils/entities'
import {
  groupIngredients,
  splitAtIngredientHeadings,
  unwrapIngredientNotes,
} from '@/utils/ingredients'
import {
  createInstructionGroup,
  createInstructionItem,
  isRedundantStepName,
  splitInstructions,
} from '@/utils/instructions'
import { parseJsonWithRepair } from '@/utils/json'
import { extractRecipeMicrodata } from '@/utils/microdata'
import { numbersInEnglish } from '@/utils/numbers'
import { parseYields } from '@/utils/parse-yields'
import {
  languageTag,
  normalizeString,
  parseMinutes,
  splitToList,
  statesTime,
} from '@/utils/parsing'
import { createRating, parseAverage, parseCount } from '@/utils/ratings'
import { mostSpecificYield } from '@/utils/yield-parts'

import type { Person, SchemaOrgData, Recipe as SchemaRecipe, Thing } from './schema-org.interface'
import {
  isAggregateRating,
  isBaseType,
  isGraphType,
  isHowToSection,
  isHowToStep,
  isOrganization,
  isPerson,
  isRecipe,
  isSchemaOrgData,
  isThingType,
  isWebPage,
  isWebSite,
} from './type-predicates'

type DurationField = 'totalTime' | 'cookTime' | 'prepTime'

/**
 * Whether a HowToStep comes from WP Recipe Maker, whose step URLs end in an
 * anchor such as `#wprm-recipe-123-step-0-1`. WP Recipe Maker publishes a
 * step's optional name ("Mix", "Preheat") only in Structured Data, never on
 * the page, so the name is not a step of its own.
 */
const isWprmStep = (step: object): boolean =>
  'url' in step && isString(step.url) && /#wprm-recipe-\d+-step-/.test(step.url)

/**
 * Reads a `@graph` that is an object as the list it stands for. PHP writes a
 * list with a gap in it as an object with the positions as keys, and JSON-LD
 * allows an only entity without a list around it.
 */
function withGraphList(data: unknown): unknown {
  const graph = isPlainObject(data) ? data['@graph'] : undefined

  if (!isPlainObject(data) || !isPlainObject(graph)) return data

  return {
    ...data,
    '@graph': isBaseType(graph) ? [graph] : Object.values(graph).filter(isPlainObject),
  }
}

export class SchemaOrgException extends ExtractionFailedException {
  constructor(field: string, value?: unknown) {
    super(field, value)
    this.name = 'SchemaOrgException'
  }
}

export class SchemaOrgJsonLdParseException extends Error {
  constructor(
    public readonly field: keyof RecipeFields,
    public readonly parseErrors: readonly unknown[],
  ) {
    const firstError = parseErrors[0]
    const parseMessage = resolveErrorMessage(firstError, 'Failed to parse JSON-LD')

    super(`Failed to parse JSON-LD while extracting "${field}": ${parseMessage}`)
    this.name = 'SchemaOrgJsonLdParseException'
  }
}

export class SchemaOrgPlugin extends ExtractorPlugin {
  name = SchemaOrgPlugin.name

  // High priority - structured data is very reliable
  priority = 90

  private schemaData: SchemaOrgData[] = []
  private recipe: SchemaRecipe = { '@type': 'Recipe' }
  private people: Record<string, Person> = {}
  private ratingsData: Record<string, AggregateRating> = {}
  private websiteName: string | null = null
  /** The `inLanguage` of the page's WebPage and WebSite entities, if any. */
  private webPageLanguage: string | null = null
  private websiteLanguage: string | null = null
  private jsonLdParseErrors: unknown[] = []
  private hasRecipeEntity = false

  private extractors: {
    [K in keyof RecipeFields]?: (language?: string | null) => RecipeFields[K]
  } = {
    siteName: this.siteName.bind(this),
    title: this.title.bind(this),
    author: this.author.bind(this),
    description: this.description.bind(this),
    image: this.image.bind(this),
    ingredients: this.ingredients.bind(this),
    instructions: this.instructions.bind(this),
    category: this.category.bind(this),
    yields: this.yields.bind(this),
    totalTime: this.totalTime.bind(this),
    cookTime: this.cookTime.bind(this),
    prepTime: this.prepTime.bind(this),
    cuisine: this.cuisine.bind(this),
    cookingMethod: this.cookingMethod.bind(this),
    rating: this.rating.bind(this),
    nutrients: this.nutrients.bind(this),
    keywords: this.keywords.bind(this),
    dietaryRestrictions: this.dietaryRestrictions.bind(this),
  }

  constructor($: CheerioAPI) {
    super($)

    this.extractJsonLdData()
    this.extractMicrodataData()
    this.processSchemaData()
  }

  supports(field: keyof RecipeFields): boolean {
    return Object.keys(this.extractors).includes(field)
  }

  extract<Key extends keyof RecipeFields>(field: Key, language?: string | null): RecipeFields[Key] {
    const extractor = this.extractors[field]

    if (!isFunction(extractor)) {
      throw new UnsupportedFieldException(field)
    }

    try {
      return extractor(language)
    } catch (error) {
      if (error instanceof SchemaOrgException && this.shouldThrowJsonLdParseException(field)) {
        throw new SchemaOrgJsonLdParseException(field, this.jsonLdParseErrors)
      }

      throw error
    }
  }

  /** Inspect recipe evidence without requiring a complete recipe extraction. */
  inspectRecipeEvidence(): RecipeEvidence {
    const ingredients = this.inspectEvidenceField(() => this.ingredients())
    const instructions = this.inspectEvidenceField(() => this.instructions())
    const signals = {
      structuredRecipeFound: this.hasRecipeEntity,
      ingredientsFound: ingredients.found,
      instructionsFound: instructions.found,
    }

    if (ingredients.found && instructions.found) {
      return { status: 'detected', ...signals }
    }

    const reasons: RecipeEvidenceReason[] = []

    if (this.hasRecipeEntity || ingredients.found || instructions.found) {
      reasons.push('partial-evidence')
    }

    if (this.jsonLdParseErrors.length > 0) {
      reasons.push('malformed-structured-data')
    }

    if (ingredients.runtimeFailure || instructions.runtimeFailure) {
      reasons.push('extractor-runtime-failure')
    }

    return reasons.length > 0
      ? { status: 'uncertain', ...signals, reasons }
      : { status: 'not-detected', ...signals }
  }

  private inspectEvidenceField(
    extract: () => RecipeFields['ingredients'] | RecipeFields['instructions'],
  ): {
    found: boolean
    runtimeFailure: boolean
  } {
    try {
      const groups = extract()
      return {
        found: groups.some((group) => group.items.length > 0),
        runtimeFailure: false,
      }
    } catch (error) {
      return {
        found: false,
        runtimeFailure: !(error instanceof ExtractionFailedException),
      }
    }
  }

  /**
   * Extracts structured JSON-LD data from the page.
   */
  private extractJsonLdData() {
    this.$('script[type="application/ld+json"]').each((_, el) => {
      try {
        const json = this.$(el).html()?.trim()

        if (json) {
          const data = withGraphList(parseJsonWithRepair(json).data)

          if (Array.isArray(data)) {
            for (const item of data) {
              if (isSchemaOrgData(item)) {
                this.schemaData.push(item)
              }
            }
          } else if (isSchemaOrgData(data)) {
            this.schemaData.push(data)
          }
        }
      } catch (error) {
        this.jsonLdParseErrors.push(error)
      }
    })
  }

  /**
   * Extracts microdata from the page.
   */
  private extractMicrodataData() {
    const microdataObjects = extractRecipeMicrodata(this.$)

    for (const obj of microdataObjects) {
      if (isSchemaOrgData(obj)) {
        this.schemaData.push(obj)
      }
    }
  }

  private pickFromObject(obj: unknown, props: string[]): string | undefined {
    if (!isPlainObject(obj)) return undefined

    for (const prop of props) {
      if (isString(obj[prop])) {
        return obj[prop]
      }
    }

    return undefined
  }

  /**
   * An `inLanguage` value as a language tag: a string, or a Language entity's
   * `alternateName` ("en") before its `name` ("English"). `null` when neither
   * is shaped like a language tag.
   */
  private inLanguage(value: unknown): string | null {
    return languageTag(this.getSchemaTextValue(value, ['alternateName', 'name']))
  }

  private getSchemaTextValue(value: unknown, props?: string[]): string {
    return normalizeString(this.getWrittenText(value, props))
  }

  /** The text of a value with its whitespace as the page wrote it. */
  private getWrittenText(
    value: unknown,
    props: string[] = ['textValue', 'name', 'title', '@id'],
  ): string | undefined {
    if (isString(value)) return value
    if (isNumber(value)) return value.toString()
    if (Array.isArray(value)) return this.getWrittenText(value[0], props)

    return this.pickFromObject(value, props)
  }

  /** The text of a HowToStep that holds it in HowToDirections instead of its own `text`. */
  private directionText(step: unknown): string {
    if (!isHowToStep(step) || isHowToSection(step)) return ''

    return [step.itemListElement]
      .flat()
      .map((direction: unknown) => this.getSchemaTextValue(direction, ['text']))
      .filter(Boolean)
      .join(' ')
  }

  private schemaValueToList(value: unknown) {
    let list: string[] = []

    if (Array.isArray(value)) {
      for (const item of value) {
        const itemValue = this.getSchemaTextValue(item)

        if (itemValue) {
          list.push(itemValue)
        }
      }
    } else if (isString(value)) {
      list = splitToList(this.getSchemaTextValue(value), LIST_COMMA)
    }

    return new Set(list)
  }

  private findEntity(item: SchemaOrgData, schemaType: string): Thing | null {
    if (isThingType(item, schemaType)) {
      return item
    }

    if (isGraphType(item)) {
      for (const graphItem of item['@graph']) {
        if (isThingType(graphItem, schemaType)) {
          return graphItem
        }
      }
    }

    return null
  }

  private getIdOrUrl(value: unknown): string | null {
    if (!isPlainObject(value)) {
      return null
    }

    if (isString(value['@id'])) {
      return value['@id']
    }

    if (isString(value.url)) {
      return value.url
    }

    return null
  }

  private processSchemaData() {
    for (const item of this.schemaData) {
      if (isGraphType(item)) {
        for (const graphItem of item['@graph']) {
          this.processSchemaItem(graphItem)
        }

        // A Recipe may carry a `@graph` of its own related nodes. It is read
        // last, so its fields win over those of a Recipe in that graph.
        if (isRecipe(item)) this.processRecipe(item)
      } else {
        this.processSchemaItem(item)
      }
    }
  }

  private processSchemaItem(obj: Thing) {
    if (isRecipe(obj)) {
      return this.processRecipe(obj)
    }

    return this.processNonRecipeThing(obj)
  }

  /**
   * Adds a Recipe's fields to those read before it, and replaces the ones both
   * have. An empty field replaces nothing: a page can have a full Recipe and
   * then an empty one, from a second plugin.
   */
  private processRecipe(obj: SchemaRecipe) {
    const published = Object.entries(obj).filter(
      ([, value]) =>
        value !== null && value !== '' && !(Array.isArray(value) && value.length === 0),
    )

    this.recipe = { ...obj, ...this.recipe, ...Object.fromEntries(published) }
    this.hasRecipeEntity = true
  }

  private shouldThrowJsonLdParseException(field: keyof RecipeFields): boolean {
    if (this.jsonLdParseErrors.length === 0) {
      return false
    }

    // siteName can come from WebSite schema without a Recipe entity.
    if (field === 'siteName') {
      return false
    }

    return !this.hasRecipeEntity
  }

  private processNonRecipeThing(obj: Thing) {
    // Extract website info
    if (isWebSite(obj)) {
      this.websiteName = this.getSchemaTextValue(obj)
      this.websiteLanguage ||= this.inLanguage(obj.inLanguage)
    }

    if (isWebPage(obj)) {
      this.webPageLanguage ||= this.inLanguage(obj.inLanguage)

      if (isBaseType(obj.mainEntity)) {
        this.processSchemaItem(obj.mainEntity)
      }
    }

    // Extract person info
    if (isPerson(obj)) {
      const key = this.getIdOrUrl(obj)
      if (key) {
        this.people[key] = obj
      }
    }

    // Extract rating info
    if (isAggregateRating(obj)) {
      const key = obj['@id']
      if (key) {
        this.ratingsData[key] = obj
      }
    }
  }

  private parseDurationField(key: DurationField, language?: string | null): number | null {
    const value = this.recipe[key]

    if (!value) return null

    if (isNumber(value)) {
      return value
    }

    return this.parseDurationText(this.durationText(key), language)
  }

  /** The text of a duration field, from a string or a QuantitativeValue's `maxValue`. */
  private durationText(key: DurationField): string {
    const value = this.recipe[key]

    if (isString(value)) {
      return decodeEntities(value)
    }

    return isBaseType(value) && 'maxValue' in value ? this.getSchemaTextValue(value.maxValue) : ''
  }

  /**
   * Whether the page states a duration in the field, readable or not. A
   * placeholder such as `N/A` or a templated `PTnullM` states nothing.
   */
  private isDurationPublished(key: DurationField): boolean {
    return statesTime(this.durationText(key))
  }

  /**
   * Parses a duration string, treating unparseable values (e.g. a templated
   * `PTnullM`) as missing instead of failing the whole field.
   */
  private parseDurationText(value: string, language?: string | null): number | null {
    try {
      return parseMinutes(value, language)
    } catch {
      return null
    }
  }

  private parseInstructions(value: unknown): RecipeFields['instructions'] {
    if (isString(value)) {
      const steps = splitInstructions(value)
      return [createInstructionGroup(null, steps.map(createInstructionItem))]
    }

    const instructions: unknown[] = Array.isArray(value) ? value.flat() : [value].flat()

    const groups: RecipeFields['instructions'] = []

    let currentGroup: { name: string | null; items: string[] } = {
      name: null,
      items: [],
    }

    for (const item of instructions) {
      const name = this.getSchemaTextValue(item, ['name'])
      const text = this.getSchemaTextValue(item, ['text']) || this.directionText(item)
      // An item typed as both a step and a section is a section if it has steps.
      const hasSectionSteps = isHowToSection(item) && Boolean(item.itemListElement)

      if (isString(item)) {
        currentGroup.items.push(normalizeString(item))
      } else if (isHowToStep(item) && !hasSectionSteps) {
        if (name && text && !isWprmStep(item) && !isRedundantStepName(name, text)) {
          currentGroup.items.push(name)
        }

        if (text) {
          currentGroup.items.push(text)
        }
      } else if (isHowToSection(item)) {
        // Save current group if it has items
        if (currentGroup.items.length > 0) {
          groups.push(
            createInstructionGroup(
              currentGroup.name,
              currentGroup.items.filter(Boolean).map(createInstructionItem),
            ),
          )
        }

        // Start new group with section name
        currentGroup = { name: name.replace(TRAILING_COLON, '') || null, items: [] }

        if (item.itemListElement) {
          const nestedResult = this.parseInstructions(item.itemListElement)
          // Merge nested items into current group
          for (const nestedGroup of nestedResult) {
            currentGroup.items.push(...nestedGroup.items.map((i) => i.value))
          }
        }
      } else if (text) {
        currentGroup.items.push(text)
      }
    }

    // Add final group if it has items
    if (currentGroup.items.length > 0) {
      groups.push(
        createInstructionGroup(
          currentGroup.name,
          currentGroup.items.filter(Boolean).map(createInstructionItem),
        ),
      )
    }

    return groups
  }

  /*****************************************************************************
   * Extractor methods
   ****************************************************************************/

  private siteName(): RecipeFields['siteName'] {
    if (isOrganization(this.recipe.publisher)) {
      const publisherName = this.getSchemaTextValue(this.recipe.publisher, [
        'name',
        'alternateName',
      ])

      if (publisherName) {
        return publisherName
      }
    }

    if (!this.websiteName) {
      throw new SchemaOrgException('siteName')
    }

    return this.websiteName
  }

  /**
   * The `inLanguage` the Structured Data declares: the Recipe's, or else the
   * page's WebPage or WebSite entity's, such as a Yoast graph declares.
   */
  public language(): RecipeFields['language'] {
    const language =
      this.inLanguage(this.recipe.inLanguage) || this.webPageLanguage || this.websiteLanguage

    if (!language) {
      throw new SchemaOrgException('language')
    }

    return language
  }

  public title(): RecipeFields['title'] {
    const title = this.getSchemaTextValue(this.recipe.name)

    if (!title) {
      throw new SchemaOrgException('title')
    }

    return title
  }

  public author(): RecipeFields['author'] {
    let { author } = this.recipe

    if (Array.isArray(author) && author.length > 0) {
      author = author[0]
    }

    const key = this.getIdOrUrl(author)

    if (key && this.people[key]) {
      author = this.people[key]
    }

    const authorName = this.getSchemaTextValue(author, ['name'])

    if (!authorName) {
      throw new SchemaOrgException('author')
    }

    return authorName
  }

  public description(): RecipeFields['description'] {
    const desc = this.getSchemaTextValue(this.recipe.description)

    if (!desc) {
      throw new SchemaOrgException('description')
    }

    return desc
  }

  public image(): RecipeFields['image'] {
    const image = this.getSchemaTextValue(this.recipe.image, ['url', 'contentUrl'])
      // An address may leave the scheme to the page: "//images.example/soup.jpg".
      .replace(/^\/\/(?=[^/])/, 'https://')

    if (!image.startsWith('http')) {
      throw new SchemaOrgException('image', image)
    }

    return image
  }

  public ingredients(): RecipeFields['ingredients'] {
    const ingredients = this.recipe.recipeIngredient ?? this.recipe.ingredients ?? []

    if (!Array.isArray(ingredients)) {
      throw new SchemaOrgException('ingredients', ingredients)
    }

    const flatIngredients = ingredients.flat()

    const ingredientValues: string[] = []

    for (const item of flatIngredients) {
      const ingredient = unwrapIngredientNotes(this.getSchemaTextValue(item))

      if (ingredient) {
        ingredientValues.push(ingredient)
      }
    }

    if (ingredientValues.length === 0) {
      throw new SchemaOrgException('ingredients', ingredients)
    }

    return splitAtIngredientHeadings(ingredientValues) ?? groupIngredients(this.$, ingredientValues)
  }

  public instructions(): RecipeFields['instructions'] {
    const instructions = this.parseInstructions(this.recipe.recipeInstructions)

    if (instructions.length === 0) {
      throw new SchemaOrgException('instructions')
    }

    return instructions
  }

  public category(): RecipeFields['category'] {
    const category = this.recipe.recipeCategory

    if (!category) {
      throw new SchemaOrgException('category')
    }

    return this.schemaValueToList(category)
  }

  /** The text of a yield, which can be a QuantitativeValue with its amount and unit apart. */
  private yieldText(entry: unknown): string {
    if (isPlainObject(entry) && 'value' in entry) {
      return [entry.value, entry.unitText]
        .map((part) => this.getWrittenText(part) ?? '')
        .join(' ')
        .trim()
    }

    return this.getWrittenText(entry) ?? ''
  }

  public yields(language?: string | null): RecipeFields['yields'] {
    const value: unknown = this.recipe.recipeYield ?? this.recipe.yield
    const entries: unknown[] = Array.isArray(value) ? value : [value]
    // A JSON number such as 1.234 is written the same way in every language.
    const texts = entries.map((entry) =>
      normalizeString(
        // Before whitespace is collapsed, because a no-break space can split thousands.
        numbersInEnglish(decodeEntities(this.yieldText(entry)), isNumber(entry) ? null : language),
      ),
    )
    const yields = mostSpecificYield(texts)

    if (!yields) {
      throw new SchemaOrgException('yields', yields)
    }

    return parseYields(yields)
  }

  public totalTime(language?: string | null): RecipeFields['totalTime'] {
    const totalTime = this.parseDurationField('totalTime', language)

    if (totalTime) return totalTime

    const prepTime = this.parseDurationField('prepTime', language)
    const cookTime = this.parseDurationField('cookTime', language)

    // A sum without a part we could not read would be too short.
    const isPartUnreadable =
      (prepTime === null && this.isDurationPublished('prepTime')) ||
      (cookTime === null && this.isDurationPublished('cookTime'))

    if ((prepTime || cookTime) && !isPartUnreadable) {
      return (prepTime ?? 0) + (cookTime ?? 0)
    }

    throw new SchemaOrgException('totalTime')
  }

  public cookTime(language?: string | null): RecipeFields['cookTime'] {
    return this.parseDurationField('cookTime', language)
  }

  public prepTime(language?: string | null): RecipeFields['prepTime'] {
    return this.parseDurationField('prepTime', language)
  }

  public cuisine(): RecipeFields['cuisine'] {
    const cuisine = this.recipe.recipeCuisine

    if (!cuisine) {
      throw new SchemaOrgException('cuisine')
    }

    return this.schemaValueToList(cuisine)
  }

  public cookingMethod(): RecipeFields['cookingMethod'] {
    const cookingMethod = this.getSchemaTextValue(this.recipe.cookingMethod)

    if (!cookingMethod) {
      throw new SchemaOrgException('cookingMethod')
    }

    return cookingMethod
  }

  /** The Recipe's AggregateRating, resolving an `@id` reference to the full entity. */
  private aggregateRating(): AggregateRating | null {
    const published: unknown = this.recipe.aggregateRating
    // The property only takes an AggregateRating, so one without a type is still a rating.
    const rating =
      isPlainObject(published) && !isBaseType(published)
        ? { ...published, '@type': 'AggregateRating' }
        : (published ?? this.findEntity(this.recipe, 'AggregateRating'))

    if (!isAggregateRating(rating)) return null

    const ratingId = rating['@id']
    return (ratingId && this.ratingsData[ratingId]) || rating
  }

  /**
   * The published average on a 0–5 scale. Averages on a larger published
   * scale (`bestRating` above 5) are rescaled.
   */
  private ratingValue(rating: AggregateRating): number | null {
    let value = parseAverage(this.getSchemaTextValue(rating.ratingValue))

    if (Number.isNaN(value)) return null

    if (value > 5) {
      const bestRating = parseAverage(this.getSchemaTextValue(rating.bestRating))
      const worstRating = parseAverage(this.getSchemaTextValue(rating.worstRating))

      if (!Number.isNaN(bestRating) && bestRating > 5) {
        const lowerBound = Number.isNaN(worstRating) ? 0 : worstRating
        const range = bestRating - lowerBound

        if (range > 0) {
          value = ((value - lowerBound) / range) * 5
        }
      }
    }

    return Math.round(value * 100) / 100
  }

  public rating(): RecipeFields['rating'] {
    const aggregate = this.aggregateRating()

    if (!aggregate) {
      throw new SchemaOrgException('rating')
    }

    const countText =
      this.getSchemaTextValue(aggregate.ratingCount) ||
      this.getSchemaTextValue(aggregate.reviewCount)
    const count = countText ? parseCount(countText) : null
    const rating = createRating(this.ratingValue(aggregate), Number.isNaN(count) ? null : count)

    if (!rating) {
      throw new SchemaOrgException('rating')
    }

    return rating
  }

  public nutrients(): RecipeFields['nutrients'] {
    const nutrients = this.recipe.nutrition

    if (!isPlainObject(nutrients)) {
      throw new SchemaOrgException('nutrients', nutrients)
    }

    const cleanedNutrients = new Map<string, string>()

    for (const [key, value] of Object.entries(nutrients)) {
      // `name` names the nutrition entity, often after the recipe.
      if (!key || key.startsWith('@') || key === 'name' || !value) continue
      cleanedNutrients.set(key, this.getSchemaTextValue(value))
    }

    return cleanedNutrients
  }

  public keywords(): RecipeFields['keywords'] {
    const { keywords } = this.recipe

    if (!keywords) {
      throw new SchemaOrgException('keywords')
    }

    // Keywords is a comma-separated text, and some sites also join several
    // into one array entry (["icing, frosting, dessert"]).
    return new Set(
      [...this.schemaValueToList(keywords)].flatMap((keyword) => splitToList(keyword, LIST_COMMA)),
    )
  }

  public dietaryRestrictions(): RecipeFields['dietaryRestrictions'] {
    const dietaryRestrictions = this.recipe.suitableForDiet

    if (!dietaryRestrictions) {
      throw new SchemaOrgException('dietaryRestrictions')
    }

    const restrictionList = new Set<string>()
    const list = this.schemaValueToList(dietaryRestrictions)

    for (const item of list) {
      const value = item.replace(/^https?:\/\/schema\.org\//, '')
      if (value) {
        restrictionList.add(value)
      }
    }

    return restrictionList
  }
}
