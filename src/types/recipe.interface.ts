import type { RECIPE_SCHEMA_VERSION } from '@/recipe-schema-version'

// The Recipe Object's types are type aliases, not interfaces: only an alias can
// be assigned to an index-signature type, such as a JSON value.

export type List = Set<string>

/** A quantity and unit found within a parsed ingredient description. */
export type DescriptionMeasurement = {
  quantity: number
  quantity2: number | null
  unitOfMeasureID: string
  unitOfMeasure: string
  unitType: 'volume' | 'mass' | 'length' | 'count' | 'other' | null
  text: string
  startIndex: number
  endIndex: number
  sourceStartIndex: number | null
  sourceEndIndex: number | null
}

/**
 * Parsed ingredient data from the parse-ingredient library.
 * @see https://github.com/jakeboone02/parse-ingredient
 */
export type ParsedIngredient = {
  /** The primary quantity (the lower quantity in a range, if applicable) */
  quantity: number | null
  /** The secondary quantity (the upper quantity in a range, or null if not applicable) */
  quantity2: number | null
  /** The unit of measure identifier (normalized key) */
  unitOfMeasureID: string | null
  /** The unit of measure as written in the ingredient string */
  unitOfMeasure: string | null
  /** The ingredient description (name of the ingredient) */
  description: string
  /** Whether the "ingredient" is actually a group header, e.g. "For icing:" */
  isGroupHeader: boolean
  /** Quantity/unit pairs found within the ingredient description */
  descriptionMeasurements?: DescriptionMeasurement[]
}

/**
 * A single ingredient item
 */
export type IngredientItem = {
  value: string
  /**
   * Parsed ingredient data from the parse-ingredient library.
   * Only present when parsing is enabled via the `parseIngredients` option.
   */
  parsed?: ParsedIngredient | null
}

/**
 * A group of ingredients with an optional group name
 */
export type IngredientGroup = {
  name: string | null
  items: IngredientItem[]
}

/**
 * All recipe ingredients as an array of groups
 */
export type Ingredients = IngredientGroup[]

/**
 * A single instruction step
 */
export type InstructionItem = {
  value: string
}

/**
 * A group of instruction steps with an optional group name
 */
export type InstructionGroup = {
  name: string | null
  items: InstructionItem[]
}

/**
 * All recipe instructions as an array of groups
 */
export type Instructions = InstructionGroup[]

/**
 * A single recipe note
 */
export type NoteItem = {
  value: string
}

/**
 * A group of recipe notes with an optional group name
 */
export type NoteGroup = {
  name: string | null
  items: NoteItem[]
}

/**
 * All recipe notes as an array of groups
 */
export type Notes = NoteGroup[]

/**
 * A Recipe Page's aggregate rating.
 */
export type Rating = {
  /** The average rating: greater than 0, and at most 5. */
  value: number
  /**
   * How many ratings the average is based on, a positive integer, or `null`
   * when the page publishes no count.
   */
  count: number | null
}

/**
 * A link with href and display text
 */
export type Link = {
  href: string
  text: string
}

/**
 * The complete, validated recipe object returned by `parse()` and
 * `safeParse()`. The library owns this type; the Zod schema in
 * `recipe-scrapers/schema` validates against it.
 */
export type RecipeObject = {
  schemaVersion: typeof RECIPE_SCHEMA_VERSION
  host: string
  title: string
  author: string | null
  ingredients: Ingredients
  instructions: Instructions
  notes?: Notes
  canonicalUrl: string
  image: string
  totalTime: number | null
  cookTime: number | null
  prepTime: number | null
  rating: Rating | null
  yields: string | null
  description: string | null
  language: string | null
  siteName: string | null
  cookingMethod: string | null
  category: string[]
  cuisine: string[]
  keywords: string[]
  dietaryRestrictions: string[]
  equipment: string[]
  links?: Link[]
  nutrients: Record<string, string>
  reviews: Record<string, string>
}

/**
 * The Recipe Fields that are `null` when unpublished and that a caller can
 * fill with text, through a `fallback*` option or before storing the recipe.
 */
export type CallerFallbackField = 'author' | 'description' | 'language' | 'yields'

/**
 * A Recipe Object in which the given fields are always text, never `null`.
 * `recipeObjectBaseSchemaWith` in `recipe-scrapers/schema` validates it.
 *
 * @example
 * type StoredRecipe = RecipeObjectWith<'author' | 'yields'>
 */
export type RecipeObjectWith<Field extends CallerFallbackField> = {
  [Key in keyof RecipeObject]: Key extends Field ? string : RecipeObject[Key]
}

export interface RecipeData {
  /**
   * The host name of the website the Scraper class is for.
   * @example 'bbcgoodfood.com'
   */
  host: string
  /**
   * The website name, as defined in the page's HTML.
   * @default null
   */
  siteName: string | null
  /**
   * The person or organization the Recipe Page credits with the recipe, or
   * `null` when the page credits no one. A brand or site name is never
   * supplied in its place; consumers can opt into one with
   * `ScraperOptions.fallbackAuthor`, which receives the site name.
   * @example 'Good Food team'
   * @default null
   */
  author: string | null
  /**
   * The title of the recipe, usually a short sentence or phrase.
   */
  title: string
  /**
   * The URL to the main image associated with the recipe,
   * usually a photograph of the completed recipe. When extraction does not
   * provide an image, consumers can opt into a fallback with
   * `ScraperOptions.fallbackImage`.
   */
  image: string
  /**
   * The canonical URL for the extracted recipe.
   * The canonical URL is the direct URL (defined by the website) at which the
   * recipe can be found. This URL will generally not contain any query
   * parameters or fragments, except those required to load the recipe.
   */
  canonicalUrl: string
  /**
   * The language the Recipe Page declares (its HTML, content-language meta tag
   * or Structured Data `inLanguage`), or `null` when it declares none. A
   * declared value that isn't shaped like a language tag, such as "English",
   * is skipped.
   * This is typically a two-letter BCP 47 language code, such as 'en' for
   * English or 'de' for German, but may also include the dialect or
   * variation, such as 'en-US' for American English.
   *
   * The language code is based on BCP 47 standards.
   * For a comprehensive list of BCP 47 language codes,
   * refer to this GitHub Gist:
   * @ref https://gist.github.com/typpo/b2b828a35e683b9bf8db91b5404f1bd1
   *
   * @default null
   */
  language: string | null
  /**
   * An list of all links found in the page HTML defined within an anchor
   * `<a>` element.
   * Only present when `linksEnabled` option is set to `true`.
   */
  links?: Link[]
  /**
   * A description of the recipe, normally a sentence or short paragraph, or
   * `null` when the Recipe Page publishes none. Consumers can opt into a
   * fallback with `ScraperOptions.fallbackDescription`.
   * @default null
   */
  description: string | null
  /**
   * The ingredients needed to make the recipe.
   *
   * This is an array of ingredient groups, where each group has a name
   * (e.g., "For the sauce", "For the dough") and a list of ingredient items.
   * When there are no groups, the group name is null.
   *
   * @example
   * [
   *   {
   *     name: 'For the sauce',
   *     items: [
   *       { value: '2 tablespoons olive oil' },
   *       { value: '1 onion, chopped' },
   *     ]
   *   }
   * ]
   */
  ingredients: Ingredients
  /**
   * A list of instructions for preparing the recipe.
   * This is usually a step-by-step guide on how to make the recipe.
   *
   * This is an array of instruction groups, where each group has a name
   * (e.g., "For the sauce", "For assembly") and a list of instruction steps.
   * When there are no groups, the group name is null.
   *
   * @example
   * [
   *   {
   *     name: 'For the dough',
   *     items: [
   *       { value: 'Mix flour and water.' },
   *       { value: 'Knead for 10 minutes.' },
   *     ]
   *   }
   * ]
   */
  instructions: Instructions
  /**
   * Optional recipe notes supplied by the recipe author.
   * This is usually extra guidance, substitutions, or storage tips.
   *
   * This is an array of note groups, where each group has a name
   * and a list of note items. When there are no groups, the group name is null.
   *
   * @example
   * [
   *   {
   *     name: null,
   *     items: [
   *       { value: 'Store in an airtight container for up to 3 weeks.' },
   *     ]
   *   }
   * ]
   */
  notes?: Notes
  /**
   * The category or categories that the recipe belongs to.
   * This can contain a mix of cuisine type (for example, country names),
   * mealtime (breakfast/dinner/etc) and dietary properties (gluten-free,
   * vegetarian). The value is defined by the website, so it may overlap with
   * other fields (e.g. `cuisine`).
   * @default Set()
   * @example ['Italian', 'Vegetarian', 'Dinner']
   */
  category: List
  /**
   * The number of items or servings the recipe will make, including the
   * quantity and unit of the yield, or `null` when the Recipe Page publishes
   * none. Consumers can opt into a fallback with `ScraperOptions.fallbackYield`.
   * @example '4 servings', '6 items', '12 cookies'.
   * @default null
   */
  yields: string | null
  /**
   * The total time (in minutes) required to complete the recipe.
   * @example 45
   */
  totalTime: number | null
  /**
   * The time (in minutes) to cook the recipe, excluding any time
   * to prepare the ingredients.
   * @default null
   * @example 30
   */
  cookTime: number | null
  /**
   * The time (in minutes) to prepare the ingredients for the recipe.
   * @default null
   * @example 15
   */
  prepTime: number | null
  /**
   * A list of cuisines that the recipe belongs to.
   * This is a `Set` of strings representing the cuisine types.
   * @example ['Italian', 'Vegetarian']
   */
  cuisine: List
  /**
   * The method of cooking the recipe.
   * @default null
   */
  cookingMethod: string | null
  /**
   * The recipe's average rating and how many ratings it's based on, or
   * `null` when the Recipe Page publishes no rating. An average published
   * with a count of 0 is a placeholder, and is `null` too.
   * @example { value: 4.5, count: 150 }
   * @default null
   */
  rating: Rating | null
  /**
   * A list of cooking equipment needed for the recipe.
   * @default Set()
   * @example ['Mixing Bowl', 'Whisk', 'Baking Tray']
   */
  equipment: List
  /**
   * Reviews of the recipe from the website.
   * The keys of the `Map` are the reviewer's name
   * and the values are the review text.
   * @default Map()
   */
  reviews: Map<string, string>
  /**
   * The nutrition information for the recipe.
   * Each nutrition entry is usually given per unit of yield,
   * i.e. per servings, or per item.
   * The keys of the `Map` are the nutrients (including calories)
   * and the values are the amount of that nutrient, including the unit.
   * @default Map()
   * @example
   * {
   *   calories: '389 calories',
   *   fatContent: '19 grams fat',
   *   // ...
   * }
   */
  nutrients: Map<string, string>
  /**
   * The dietary restrictions specified by the recipe.
   * @default Set()
   * @example ['Vegan Diet', 'Vegetarian Diet']
   */
  dietaryRestrictions: List
  /**
   * A list of keywords associated with a recipe.
   * @example ['easy', 'quick', 'dinner']
   */
  keywords: List
}

/**
 * The fields of a recipe that can be extracted from the supplied HTML.
 * The 'host' field is omitted because it is a static field
 * that is not extracted.
 */
export type RecipeFields = Omit<RecipeData, 'host'>

/**
 * The fields that aren't required for a recipe to be valid.
 */
export type OptionalRecipeFields = Pick<
  RecipeFields,
  | 'author'
  | 'description'
  | 'yields'
  | 'siteName'
  | 'category'
  | 'cookTime'
  | 'prepTime'
  | 'totalTime'
  | 'cuisine'
  | 'cookingMethod'
  | 'rating'
  | 'equipment'
  | 'reviews'
  | 'nutrients'
  | 'dietaryRestrictions'
  | 'keywords'
  | 'links'
  | 'notes'
>
