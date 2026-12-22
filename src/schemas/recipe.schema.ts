import { z } from 'zod'

import { fillTotalTime, hasConsistentTimes, INCONSISTENT_TIMES_ISSUE } from '@/recipe-rules'
import { RECIPE_SCHEMA_VERSION, readSchemaVersion } from '@/recipe-schema-version'
import { upgradeRecipeObject } from '@/recipe-upgrade'
import type { CallerFallbackField } from '@/types/recipe.interface'

import { zHttpUrl, zNonEmptyArray, zPositiveInteger, zString } from './common.schema'

export { RECIPE_SCHEMA_VERSION }

/** A quantity and unit found within a parsed ingredient description. */
export const DescriptionMeasurementSchema = z.object({
  quantity: z.number().nonnegative(),
  quantity2: z.number().nonnegative().nullable(),
  unitOfMeasureID: z.string(),
  unitOfMeasure: z.string(),
  unitType: z.enum(['volume', 'mass', 'length', 'count', 'other']).nullable(),
  text: z.string(),
  startIndex: z.int().nonnegative(),
  endIndex: z.int().nonnegative(),
  sourceStartIndex: z.int().nonnegative().nullable(),
  sourceEndIndex: z.int().nonnegative().nullable(),
})

/**
 * Schema for a parsed ingredient from the parse-ingredient library.
 * This represents the structured data extracted from an ingredient string.
 * @see https://github.com/jakeboone02/parse-ingredient
 */
export const ParsedIngredientSchema = z.object({
  /** The primary quantity (the lower quantity in a range, if applicable) */
  quantity: z.number().nonnegative().nullable(),
  /** The secondary quantity (the upper quantity in a range, or null if not
   * applicable) */
  quantity2: z.number().nonnegative().nullable(),
  /** The unit of measure identifier (normalized key) */
  unitOfMeasureID: z.string().nullable(),
  /** The unit of measure as written in the ingredient string */
  unitOfMeasure: z.string().nullable(),
  /** The ingredient description (name of the ingredient) */
  description: z.string(),
  /** Whether the "ingredient" is actually a group header, e.g. "For icing:" */
  isGroupHeader: z.boolean(),
  /** Quantity/unit pairs found within the ingredient description */
  descriptionMeasurements: z.array(DescriptionMeasurementSchema).optional(),
})

/**
 * Schema for a single ingredient item
 */
export const IngredientItemSchema = z.object({
  value: zString('Ingredient value'),
  /**
   * Parsed ingredient data from the parse-ingredient library.
   * Only present when parsing is enabled via `parseIngredients` option.
   */
  parsed: ParsedIngredientSchema.optional().nullable(),
})

/**
 * Schema for a group of ingredients
 */
export const IngredientGroupSchema = z.object({
  name: zString('Ingredient group name').nullable(),
  items: zNonEmptyArray(IngredientItemSchema, 'Ingredient'),
})

/**
 * Schema for all recipe ingredients
 * Must have at least one group with at least one ingredient
 */
export const IngredientsSchema = z
  .array(IngredientGroupSchema, 'Ingredients must be an array')
  .min(1, 'Recipe must have at least one ingredient group')

/**
 * Schema for a single instruction step
 */
export const InstructionItemSchema = z.object({
  value: zString('Instruction value'),
})

/**
 * Schema for a group of instruction steps
 */
export const InstructionGroupSchema = z.object({
  name: zString('Instruction group name').nullable(),
  items: zNonEmptyArray(InstructionItemSchema, 'Instruction'),
})

/**
 * Schema for all recipe instructions
 * Must have at least one group with at least one step
 */
export const InstructionsSchema = z
  .array(InstructionGroupSchema, 'Instructions must be an array')
  .min(1, 'Recipe must have at least one instruction group')

/**
 * Schema for a single recipe note
 */
export const NoteItemSchema = z.object({
  value: zString('Note value'),
})

/**
 * Schema for a group of recipe notes
 */
export const NoteGroupSchema = z.object({
  name: zString('Note group name').nullable(),
  items: zNonEmptyArray(NoteItemSchema, 'Note'),
})

/**
 * Schema for all recipe notes
 * Must have at least one group with at least one note
 */
export const NotesSchema = z
  .array(NoteGroupSchema, 'Notes must be an array')
  .min(1, 'Recipe must have at least one note group')

/**
 * Schema for a Recipe Page's aggregate rating. An average of 0, or one
 * published with a count of 0, is no rating, so neither is accepted here.
 */
export const RatingSchema = z.object({
  value: z
    .number('Rating value must be a number')
    .positive('Rating value must be greater than 0')
    .max(5, 'Rating value must be at most 5'),
  count: z
    .int('Rating count must be an integer')
    .positive('Rating count must be greater than 0')
    .nullable(),
})

/**
 * Schema for a link object
 */
export const LinkSchema = z.object({
  href: zHttpUrl('Link href'),
  text: zString('Link text'),
})

/** Schemas for the text a caller can guarantee, before `null` is allowed. */
const callerFallbackFields = {
  author: zString('Author', { max: 255 }),
  description: zString('Description'),
  language: zString('Language', { min: 2 }),
  yields: zString('Yields'),
} satisfies Record<CallerFallbackField, z.ZodType<string>>

/**
 * Base RecipeObject schema without cross-field validations.
 * Use this schema when you need to extend the recipe object with custom fields.
 *
 * @example
 * ```ts
 * import { RecipeObjectBaseSchema, applyRecipeValidations } from 'recipe-scrapers/schema'
 *
 * const MyCustomRecipeSchema = RecipeObjectBaseSchema.extend({
 *   customField: z.string(),
 * })
 *
 * // Apply the standard recipe validations
 * const MyValidatedRecipeSchema = applyRecipeValidations(MyCustomRecipeSchema)
 * ```
 */
export const RecipeObjectBaseSchema = z.object({
  // Schema version for migrations
  // The base schema accepts only the current version. Older records must have
  // their content upgraded first: applyRecipeValidations runs
  // upgradeRecipeObject before this schema, and so does RecipeObjectSchema.
  // Accepting an older version here would strip its old fields (such as
  // `ratings`) and label what is left as current.
  // A record without a version is read as current, so an older one loses those
  // fields here; wrap the schema to upgrade it.
  schemaVersion: z
    .unknown()
    .default(RECIPE_SCHEMA_VERSION)
    .superRefine((value, ctx) => {
      const version = readSchemaVersion(value)

      if (version === null) {
        ctx.addIssue({
          code: 'custom',
          message: `Schema version must be one this library can read, up to ${RECIPE_SCHEMA_VERSION}`,
        })
      } else if (version < RECIPE_SCHEMA_VERSION) {
        ctx.addIssue({
          code: 'custom',
          message: `Schema version ${version} must be upgraded to ${RECIPE_SCHEMA_VERSION} first: wrap the schema with applyRecipeValidations, or call upgradeRecipeObject`,
        })
      }
    })
    .transform(() => RECIPE_SCHEMA_VERSION)
    .describe('Schema version for recipe data migrations'),

  // Required fields
  host: z.hostname('Host must be a valid hostname'),

  title: zString('Title', { max: 500 }),

  author: callerFallbackFields.author.nullable().default(null),

  ingredients: IngredientsSchema,
  instructions: InstructionsSchema,
  notes: NotesSchema.optional(),

  // URL fields
  canonicalUrl: zHttpUrl('Canonical URL'),
  image: zHttpUrl('Image'),

  // Time fields (in minutes)
  totalTime: zPositiveInteger('Total time'),
  cookTime: zPositiveInteger('Cook time'),
  prepTime: zPositiveInteger('Prep time'),

  // Ratings
  rating: RatingSchema.nullable().default(null),

  // String fields
  yields: callerFallbackFields.yields.nullable().default(null),
  description: callerFallbackFields.description.nullable().default(null),

  language: callerFallbackFields.language.nullable().default(null),

  siteName: zString('Site name').nullable(),

  cookingMethod: zString('Cooking method').nullable(),

  // List fields
  category: z.array(zString('Category item'), 'Category must be an array').default([]),

  cuisine: z.array(zString('Cuisine item'), 'Cuisine must be an array').default([]),

  keywords: z.array(zString('Keyword item'), 'Keywords must be an array').default([]),

  dietaryRestrictions: z
    .array(zString('Dietary restriction item'), 'Dietary restrictions must be an array')
    .default([]),

  equipment: z.array(zString('Equipment item'), 'Equipment must be an array').default([]),

  links: z.array(LinkSchema, 'Links must be an array').optional(),

  // Complex fields
  nutrients: z.record(z.string(), z.string(), 'Nutrients must be an object').default({}),

  reviews: z.record(z.string(), z.string(), 'Reviews must be an object').default({}),
})

type BaseShape = typeof RecipeObjectBaseSchema.shape

/**
 * Whether a list of fields is known to contain `Field`. It isn't when the list
 * is typed as a plain array, or when an entry could be one of several fields.
 */
type Includes<Fields extends readonly unknown[], Field> = Fields extends readonly [
  infer First,
  ...infer Rest,
]
  ? [First] extends [Field]
    ? true
    : Includes<Rest, Field>
  : false

/**
 * The base schema's shape with text required in the given fields. Written out
 * because the type that Zod's `extend` infers here changes when the declaration
 * is emitted: with two or more fields, each became nullable again.
 */
type BaseShapeWith<Fields extends readonly CallerFallbackField[]> = {
  [Key in keyof BaseShape]: Key extends CallerFallbackField
    ? Includes<Fields, Key> extends true
      ? (typeof callerFallbackFields)[Key]
      : BaseShape[Key]
    : BaseShape[Key]
}

/**
 * Creates a `RecipeObjectBaseSchema` that requires text in the given fields,
 * for recipes whose fields you always fill. Extend it like the base schema,
 * then wrap it with `applyRecipeValidations`.
 *
 * @param fields - The fields that may not be `null` or left out. Write the list
 * inline or `as const`; fields TypeScript can't tell are in it stay nullable in
 * the output type.
 * @returns A Zod object schema whose output matches `RecipeObjectWith`
 *
 * @example
 * ```ts
 * const StoredRecipeSchema = applyRecipeValidations(
 *   recipeObjectBaseSchemaWith(['author', 'yields']),
 * )
 * ```
 */
export function recipeObjectBaseSchemaWith<const Fields extends readonly CallerFallbackField[]>(
  fields: Fields,
): z.ZodObject<BaseShapeWith<Fields>> {
  const required = Object.fromEntries(fields.map((field) => [field, callerFallbackFields[field]]))

  // oxlint-disable-next-line typescript/consistent-type-assertions -- fromEntries widens the keys to string; they are exactly `fields`, so the shape is BaseShapeWith<Fields>.
  const shape = { ...RecipeObjectBaseSchema.shape, ...required } as BaseShapeWith<Fields>

  return z.object(shape)
}

/**
 * Applies recipe-specific transformations and validations to a schema.
 * Use this when extending RecipeObjectBaseSchema with custom fields.
 *
 * @param schema - A Zod object schema that includes
 * all RecipeObjectBaseSchema fields
 * @returns A schema with transforms and field validations applied
 *
 * @example
 * ```ts
 * const CustomSchema = RecipeObjectBaseSchema.extend({
 *   tags: z.array(z.string()),
 * })
 *
 * const ValidatedCustomSchema = applyRecipeValidations(CustomSchema)
 * ```
 */
export function applyRecipeValidations<T extends z.infer<typeof RecipeObjectBaseSchema>>(
  schema: z.ZodType<T>,
) {
  return (
    z
      .preprocess(upgradeRecipeObject, schema)
      .transform((data) => fillTotalTime(data))
      // A copy, because Zod modifies the object it is given.
      .refine((data) => hasConsistentTimes(data), { ...INCONSISTENT_TIMES_ISSUE })
  )
}

/**
 * Strict RecipeObject schema with all validations enforced.
 * This is the standard schema used by recipe scrapers.
 *
 * For custom extensions, use RecipeObjectBaseSchema.extend() and then
 * apply validations with applyRecipeValidations().
 */
export const RecipeObjectSchema = z.compile(applyRecipeValidations(RecipeObjectBaseSchema))
