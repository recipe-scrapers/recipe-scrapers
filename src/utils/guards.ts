/*******************************************************************************
 * Composable type guards for checking the shape of untrusted page data, such
 * as a `__NEXT_DATA__` payload, without a validation library.
 ******************************************************************************/
import { isPlainObject, isString } from '.'

/** A function that checks a value and narrows it to `T`. */
export type Guard<T> = (value: unknown) => value is T

/** The type a guard narrows to. */
export type GuardType<G> = G extends Guard<infer T> ? T : never

type Shape = Record<string, Guard<unknown>>

type ShapeType<S extends Shape> = { [K in keyof S]: GuardType<S[K]> }

/** Whether a value is a string that parses as an absolute URL. */
export function isUrl(value: unknown): value is string {
  return isString(value) && URL.canParse(value)
}

/**
 * Creates a guard for a plain object whose fields pass the given guards.
 * Extra fields are allowed and not checked.
 *
 * @param shape A guard for each field to check
 */
export function isShape<S extends Shape>(shape: S): Guard<ShapeType<S>> {
  return (value): value is ShapeType<S> =>
    isPlainObject(value) && Object.entries(shape).every(([key, guard]) => guard(value[key]))
}

/**
 * Creates a guard for an array whose every item passes `guard`.
 *
 * @param guard The guard each item must pass
 */
export function isArrayOf<T>(guard: Guard<T>): Guard<T[]> {
  return (value): value is T[] => Array.isArray(value) && value.every(guard)
}

/**
 * Creates a guard that also accepts `undefined`, for an optional field.
 *
 * @param guard The guard for a present value
 */
export function isOptional<T>(guard: Guard<T>): Guard<T | undefined> {
  return (value): value is T | undefined => value === undefined || guard(value)
}

/**
 * Creates a guard that also accepts `null` and `undefined`.
 *
 * @param guard The guard for a present value
 */
export function isNullish<T>(guard: Guard<T>): Guard<T | null | undefined> {
  return (value): value is T | null | undefined =>
    value === null || value === undefined || guard(value)
}

/**
 * Creates a guard that also accepts `null`.
 *
 * @param guard The guard for a present value
 */
export function isNullable<T>(guard: Guard<T>): Guard<T | null> {
  return (value): value is T | null => value === null || guard(value)
}
