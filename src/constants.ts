import type { OptionalRecipeFields, RecipeFields } from './types/recipe.interface'
import { isString } from './utils'

// Default values for optional recipe fields
const OPTIONAL_RECIPE_FIELD_DEFAULT_VALUES = {
  author: null,
  description: null,
  yields: null,
  siteName: null,
  category: new Set<string>(),
  cookTime: null,
  prepTime: null,
  totalTime: null,
  cuisine: new Set<string>(),
  cookingMethod: null,
  ratings: null,
  ratingsCount: null,
  equipment: new Set<string>(),
  reviews: new Map<string, string>(),
  nutrients: new Map<string, string>(),
  dietaryRestrictions: new Set<string>(),
  keywords: new Set<string>(),
  notes: undefined,
} as const satisfies OptionalRecipeFields

type OptionalRecipeFieldDefaultValues = typeof OPTIONAL_RECIPE_FIELD_DEFAULT_VALUES

type OptionalRecipeFieldWithDefault = keyof OptionalRecipeFieldDefaultValues

export function isOptionalRecipeField(
  field: keyof RecipeFields,
): field is OptionalRecipeFieldWithDefault {
  return field in OPTIONAL_RECIPE_FIELD_DEFAULT_VALUES
}

/**
 * Whether an extracted value says nothing about the field, so its default
 * applies: missing, blank text, or 0. A ratings count of 0 is a Published
 * Value: it marks the rating published with it as a placeholder.
 */
export function isUnpublishedValue(field: keyof RecipeFields, value: unknown): boolean {
  if (field === 'ratingsCount' && value === 0) return false

  return !value || (isString(value) && value.trim() === '')
}

export function getOptionalRecipeFieldDefault<Key extends OptionalRecipeFieldWithDefault>(
  field: Key,
): OptionalRecipeFieldDefaultValues[Key] {
  // A copy, so callers can't mutate the shared Set and Map defaults.
  return structuredClone(OPTIONAL_RECIPE_FIELD_DEFAULT_VALUES[field])
}
