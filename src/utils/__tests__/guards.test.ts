import { describe, expect, expectTypeOf, it } from 'bun:test'

import { isBoolean, isNumber, isString } from '..'
import { type GuardType, isArrayOf, isNullish, isOptional, isShape, isUrl } from '../guards'

const isIngredient = isShape({
  name: isString,
  amount: isNullish(isNumber),
  optional: isOptional(isBoolean),
})

describe('guards', () => {
  it('accepts objects matching the shape, ignoring extra keys', () => {
    expect(isIngredient({ name: 'flour', amount: 2, extra: true })).toBe(true)
    expect(isIngredient({ name: 'salt', amount: null })).toBe(true)
    expect(isIngredient({ name: 'salt' })).toBe(true)
  })

  it('rejects objects with a wrong or missing required field', () => {
    expect(isIngredient({ amount: 2 })).toBe(false)
    expect(isIngredient({ name: 'flour', amount: '2' })).toBe(false)
    expect(isIngredient({ name: 'flour', optional: null })).toBe(false)
    expect(isIngredient(null)).toBe(false)
    expect(isIngredient(['flour'])).toBe(false)
  })

  it('checks every array item', () => {
    const isIngredients = isArrayOf(isIngredient)

    expect(isIngredients([{ name: 'a' }, { name: 'b', amount: 1 }])).toBe(true)
    expect(isIngredients([{ name: 'a' }, { amount: 1 }])).toBe(false)
    expect(isIngredients({ name: 'a' })).toBe(false)
  })

  it('accepts only absolute URLs as URLs', () => {
    expect(isUrl('https://example.com/rice.jpg')).toBe(true)
    expect(isUrl('/rice.jpg')).toBe(false)
    expect(isUrl(42)).toBe(false)
  })

  it('infers the checked type', () => {
    expectTypeOf<GuardType<typeof isIngredient>>().toEqualTypeOf<{
      name: string
      amount: number | null | undefined
      optional: boolean | undefined
    }>()
  })
})
