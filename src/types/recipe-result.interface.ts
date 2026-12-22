import type { StandardSchemaV1 } from '@standard-schema/spec'

import type { SafeParseFailureResult } from '../safe-parse-result'
import type { CallerFallbackField, RecipeObject, RecipeObjectWith } from './recipe.interface'
import type { ScraperOptions } from './scraper.interface'

/** The option that supplies each field's Caller Fallback. */
interface FallbackOptionNames {
  author: 'fallbackAuthor'
  description: 'fallbackDescription'
  language: 'fallbackLanguage'
  yields: 'fallbackYield'
}

/** A fallback that always gives text: a string, or a function returning one. */
type TextFallback = string | ((...args: never[]) => string)

/**
 * The fields whose fallback is known to give text. An option that is optional,
 * or may be `undefined` or return `null`, guarantees nothing.
 */
type GuaranteedField<Options> = {
  [Field in CallerFallbackField]: Options extends Record<FallbackOptionNames[Field], TextFallback>
    ? Field
    : never
}[CallerFallbackField]

/**
 * The Recipe Object that `parse()` returns for the given options:
 *
 * - With a `schema`, that schema's output.
 * - Otherwise a `RecipeObject` in which each field with a fallback that always
 *   gives text is a `string`.
 *
 * Options typed as plain `ScraperOptions` give a plain `RecipeObject`.
 *
 * @example
 * type Recipe = RecipeResult<{ fallbackAuthor: string }> // author: string
 */
export type RecipeResult<Options extends ScraperOptions> = Options extends unknown
  ? 'schema' extends keyof Options
    ? Options extends { schema: StandardSchemaV1<unknown, infer Output extends RecipeObject> }
      ? Output
      : RecipeObject
    : RecipeObjectWith<GuaranteedField<Options>>
  : never

/** A field that a `fallback*` option can fill. */
export type FallbackField = CallerFallbackField | 'image'

/**
 * The Safe Parse Result of a Recipe Page, which also reports the fields the
 * page didn't publish and a Caller Fallback filled.
 */
export type RecipeSafeParseResult<Recipe extends RecipeObject = RecipeObject> =
  | {
      success: true
      data: Recipe
      /**
       * The fields a `fallback*` option filled, in alphabetical order; empty
       * when none was needed. A field that is `null` in `data` isn't listed.
       */
      filledByFallback: FallbackField[]
    }
  | SafeParseFailureResult

/**
 * Rejects keys `Known` doesn't have, which a type parameter would otherwise
 * let through, so a misspelled option is still a type error.
 */
export type NoUnknownKeys<Options, Known> = Record<Exclude<keyof Options, keyof Known>, never>
