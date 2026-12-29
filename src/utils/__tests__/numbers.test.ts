import { describe, expect, it } from 'bun:test'

import { numbersInEnglish, parseNumber } from '../numbers'

const read = (text: string, language: string | null) =>
  parseNumber(numbersInEnglish(text, language))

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
  ])('reads "%s" by its shape in every language', (text, value) => {
    for (const language of ['de', 'en', null]) {
      expect(read(text, language)).toBe(value)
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
    expect(read(text, language)).toBe(value)
  })

  it.each([
    ['1\u00a0200', 1200],
    ['1\u202f200', 1200],
    ['1\u00a0234\u00a0567', 1_234_567],
    ['1\u00a0200,5', 1200.5],
  ])('reads "%s", split by a no-break space, in every language', (text, value) => {
    for (const language of ['fr', 'en', null]) {
      expect(read(text, language)).toBe(value)
    }
  })

  it('joins them before a size with nothing after it, and before other words', () => {
    expect(numbersInEnglish('1\u00a0200 g', 'fr')).toBe('1200 g')
    expect(numbersInEnglish('1\u00a0200 gros biscuits', 'fr')).toBe('1200 gros biscuits')
    expect(numbersInEnglish('1\u00a0200-1\u00a0500 portions', 'fr')).toBe('1200-1500 portions')
  })

  it.each([
    '4 250 g steaks',
    // Four steaks, on a page that puts a no-break space between any two words.
    '4\u00a0250\u00a0g steaks',
    '4\u00a0250\u00a0ml\u00a0jars',
    '2\u00a0100-g portions',
    '4\u00a0250-gram steaks',
    '4\u00a0250\u00a0Gram steaks',
    '4\u00a0250\u00a0grammes de steak',
    '2\u00a0400\u00a0ounce cans',
    '4\u00a0500\u00a0ML jars',
    '4\u00a0500\u00a0milliliter jars',
    '1\u00a020 minutes',
    '1\u00a02000',
    '2020\u00a0250',
    '0\u00a0250',
    '1\u00a0200/4',
    '1.5\u00a0200',
  ])('keeps the numbers of "%s" apart', (text) => {
    expect(numbersInEnglish(text, 'fr')).toBe(text)
  })

  it('reads long runs of digits and no-break spaces in linear time', () => {
    const started = performance.now()

    numbersInEnglish(`${'1\u00a0200'.repeat(40_000)}x`, 'fr')
    numbersInEnglish(`1${'\u00a0200'.repeat(50_000)}/`, 'fr')
    numbersInEnglish(`1\u00a0200${'\u00a0'.repeat(200_000)}x`, 'fr')
    expect(performance.now() - started).toBeLessThan(500)
  })

  it.each(['1,2,3', '1.23.456', '1,234.567.890', '4 5', 'four'])('does not read "%s"', (text) => {
    expect(parseNumber(text)).toBeNaN()
  })
})

describe('numbersInEnglish', () => {
  it.each([
    ['1.200 g (ca. 1.500 St\u00fcck)', '1200 g (ca. 1500 St\u00fcck)'],
    ['1.000-1,200 kg', '1000-1.200 kg'],
    ['1,5 l, 1.234.567 und 1.234,5', '1,5 l, 1.234.567 und 1.234,5'],
    ['24.12.2026, 0.125, 1234.567', '24.12.2026, 0.125, 1234.567'],
    ['etwa 1.200.', 'etwa 1200.'],
  ])('rewrites only what English would misread in "%s"', (text, english) => {
    expect(numbersInEnglish(text, 'de')).toBe(english)
    expect(numbersInEnglish(text, 'en')).toBe(text)
    expect(numbersInEnglish(text, null)).toBe(text)
  })

  it('rewrites long text in linear time', () => {
    const started = performance.now()

    numbersInEnglish('1.234 m '.repeat(100_000), 'de')
    numbersInEnglish('1.234'.repeat(100_000), 'de')
    numbersInEnglish('1'.repeat(500_000), 'de')
    expect(performance.now() - started).toBeLessThan(1000)
  })
})
