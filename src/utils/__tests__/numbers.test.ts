import { describe, expect, it } from 'bun:test'

import { groupedIn, parseNumber } from '../numbers'

describe('parseNumber', () => {
  it.each([
    ['12', 12],
    ['1234', 1234],
    ['1.5', 1.5],
    ['1,5', 1.5],
    ['1,25', 1.25],
    ['0.125', 0.125],
    ['0,125', 0.125],
    ['1234.567', 1234.567],
    ['1.2345', 1.2345],
    ['1.234.567', 1_234_567],
    ['1,234,567', 1_234_567],
    ['1.234,5', 1234.5],
    ['1,234.5', 1234.5],
    ['1 234', 1234],
    ["1'234", 1234],
    ['1\u2019234\u2019567', 1_234_567],
  ])('reads "%s" by its shape in every language', (text, value) => {
    for (const language of ['de', 'en', null]) {
      expect(parseNumber(text, groupedIn(language))).toBe(value)
    }
  })

  it.each([
    ['de', '1.234', 1234],
    ['de', '1,234', 1.234],
    ['pt-br', '1.234', 1234],
    ['de_DE', '1.234', 1234],
    ['en', '1.234', 1.234],
    ['en-US', '1,234', 1234],
    // Swiss German writes a decimal point, unlike other German.
    ['de-CH', '1.234', 1.234],
    [null, '1.234', 1.234],
    [null, '1,234', 1234],
    ['xx', '1,234', 1234],
    ['not a language', '1,234', 1234],
  ])('settles an ambiguous number by the language: %s "%s"', (language, text, value) => {
    expect(parseNumber(text, groupedIn(language))).toBe(value)
  })

  it.each(['1,2,3', '1.23.456', '1,234.567.890', '4 5', 'four'])('does not read "%s"', (text) => {
    expect(parseNumber(text, groupedIn('en'))).toBeNaN()
  })
})
