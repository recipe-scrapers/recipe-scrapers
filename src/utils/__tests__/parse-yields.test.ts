import { describe, expect, it } from 'bun:test'

import { parseYields } from '../parse-yields'
import { mostSpecificYield } from '../yield-parts'

describe('parseYields', () => {
  it('should throw for empty input', () => {
    expect(() => parseYields('')).toThrow()
  })

  it('should handle single serving yield', () => {
    expect(parseYields('1 serving')).toBe('1 serving')
  })

  it('should handle plural servings yield', () => {
    expect(parseYields('4 servings')).toBe('4 servings')
  })

  it('should handle item yields', () => {
    expect(parseYields('2 items')).toBe('2 items')
  })

  it('keeps both ends of a range', () => {
    expect(parseYields('4-6 servings')).toBe('4-6 servings')
    expect(parseYields('4 \u2013 6 serving(s)')).toBe('4-6 servings')
    expect(parseYields('2 to 3 servings')).toBe('2-3 servings')
    expect(parseYields('Serves 10 to 12')).toBe('10-12 servings')
    expect(parseYields('28-32 cookies')).toBe('28-32 cookies')
    expect(parseYields('ok. 4- 5')).toBe('4-5 servings')
    expect(parseYields('1-2 loaves')).toBe('1-2 loaves')
    expect(parseYields('12 - 12 Servings')).toBe('12 servings')
  })

  it.each([
    '4 tot 6 personen',
    '4 bis 6 Portionen',
    '4 \u00e0 6 personnes',
    '4 a 6 personas',
    '4 till 6 portioner',
    '4 a\u017e 6 porci\u00ed',
  ])('reads the range in "%s"', (text) => {
    expect(parseYields(text)).toBe('4-6 servings')
  })

  it.each([
    '4 porzioni',
    'Voor 4 personen',
    'Personen 4',
    '4 personnes',
    '4 por\u00e7\u00f5es',
    '4 PORSJONER',
    '4 port',
    '4 porcie',
    '4\u4eba\u5206',
    '4 people',
    '4 small servings',
    'Makes: 4 Servings',
  ])('reads "%s" as servings', (text) => {
    expect(parseYields(text)).toBe('4 servings')
  })

  it('reads words for pieces in other languages as items', () => {
    expect(parseYields('12 pezzi')).toBe('12 items')
    expect(parseYields('12 St\u00fcck')).toBe('12 items')
    expect(parseYields('4 st')).toBe('4 items')
  })

  it.each([
    '750 g di crema pasticcera',
    '750 g cake',
    '9 rice balls',
    '10-12 blondies',
    '4 as a main, 8 as a side',
    '9 large or 16 small brownies',
    '1 9-inch cake',
    '9x13 pan',
    '4/6 personnes',
    '6-4 servings',
    '1,000 cookies',
    '1/0 cups',
    '12 inch pizza',
    '1 pan of 20 cm',
  ])('keeps "%s" as written', (text) => {
    expect(parseYields(text)).toBe(text)
  })

  it('drops words that only introduce the number', () => {
    expect(parseYields('Makes 6 burritos')).toBe('6 burritos')
    expect(parseYields('Makes about 6 burritos')).toBe('6 burritos')
    expect(parseYields('Yield: 6-8 burritos')).toBe('6-8 burritos')
    expect(parseYields('Makes \u00bd sheet pan')).toBe('\u00bd sheet pan')
    expect(parseYields('Makes enough for 2 pizzas')).toBe('Makes enough for 2 pizzas')
    expect(parseYields('Yield: 12')).toBe('12 servings')
  })

  it('counts servings after "Serves" whatever follows', () => {
    expect(parseYields('Serves 4 as a main')).toBe('4 servings')
  })

  it('reads fractions and decimals', () => {
    expect(parseYields('1 1/2 cups')).toBe('1 1/2 cups')
    expect(parseYields('1\u00bd cups')).toBe('1 1/2 cups')
    expect(parseYields('1/2 cup')).toBe('1/2 cup')
    expect(parseYields('2.5 liters')).toBe('2.5 liters')
  })

  it('reads the unit next to the number, not one in the parenthetical', () => {
    expect(parseYields('6 Servings (Makes 1 1/2 cups)')).toBe('6 servings')
    expect(parseYields('2 (9-inch) cakes')).toBe('2 cakes (9-inch)')
    expect(parseYields('8 cookie(s)')).toBe('8 cookies')
  })

  it('should leave paranthetical information intact', () => {
    expect(parseYields('5 cups (about 120 to 160 crackers)')).toBe(
      '5 cups (about 120 to 160 crackers)',
    )
  })

  it('keeps the parenthetical from the first line that closes one', () => {
    expect(parseYields('5 cups (about 120 (or more) crackers) total')).toBe(
      '5 cups (about 120 (or more) crackers)',
    )
    expect(parseYields('5 cups (unclosed')).toBe('5 cups')
    expect(
      parseYields(`5 cups (about
120 crackers)`),
    ).toBe('5 cups')
    expect(
      parseYields(`5 cups
(about 120 crackers)`),
    ).toBe('5 cups (about 120 crackers)')
  })

  it('throws for whitespace-only input', () => {
    expect(() => parseYields(' \n ')).toThrow()
  })

  it('returns text without a number as written rather than a 0 yield', () => {
    expect(parseYields('Tablespoon')).toBe('Tablespoon')
    expect(parseYields('dozen')).toBe('dozen')
    expect(parseYields('Makes a batch')).toBe('Makes a batch')
    expect(parseYields('Serves a crowd')).toBe('Serves a crowd')
    expect(parseYields('Makes two loaves')).toBe('Makes two loaves')
    expect(parseYields('Barbecue for friends')).toBe('Barbecue for friends')
    expect(parseYields('  Makes\n a batch ')).toBe('Makes a batch')
  })

  it('still reads the yield type when the text has a number', () => {
    expect(parseYields('Makes 2 loaves')).toBe('2 loaves')
    expect(parseYields('1 loaf')).toBe('1 loaf')
    expect(parseYields('2 dozen')).toBe('2 dozen')
    expect(parseYields('12 Cupcakes')).toBe('12 cupcakes')
    expect(parseYields('8 hamburger buns')).toBe('8 hamburger buns')
  })

  it('reads the yield type that follows the number', () => {
    expect(parseYields('4 dozen cookies')).toBe('4 dozen')
    expect(parseYields('1 dozen cookies')).toBe('1 dozen')
    expect(parseYields('24 cookies (2 dozen)')).toBe('24 cookies (2 dozen)')
    expect(parseYields('2 batches of brownies')).toBe('2 batches')
    expect(parseYields('Batch of 24 cookies')).toBe('24 cookies')
    expect(parseYields('1 pound cake')).toBe('1 pound')
  })

  it('falls back to a yield type before the number', () => {
    expect(parseYields('Cookies: 24')).toBe('24 cookies')
  })

  it('matches yield types as whole words', () => {
    expect(parseYields('Barbecue for 4')).toBe('4 servings')
    expect(parseYields('Serves 6 (pieceful)')).toBe('6 servings')
    expect(parseYields('16 bars')).toBe('16 bars')
  })

  it('parses long input in linear time', () => {
    const started = performance.now()

    expect(parseYields(`5 cups ${'('.repeat(200_000)}`)).toBe('5 cups')
    expect(parseYields('a'.repeat(200_000))).toBe('a'.repeat(200_000))
    expect(parseYields(`4 ${'a'.repeat(200_000)}`)).toBe(`4 ${'a'.repeat(200_000)}`)
    expect(parseYields('1'.repeat(200_000))).toBe('1'.repeat(200_000))
    parseYields('4 (s)'.repeat(40_000))
    parseYields('makes '.repeat(40_000))
    parseYields(`4 ${'small '.repeat(40_000)}`)
    parseYields(`${' '.repeat(200_000)}4`)
    parseYields(`a${' '.repeat(200_000)}b 4`)
    parseYields(`${'serves '.repeat(40_000)}4 x`)
    expect(performance.now() - started).toBeLessThan(1000)
  })

  it('should be deterministic across repeated calls', () => {
    expect(parseYields('Makes 3')).toBe('3 items')
    expect(parseYields('Makes 3')).toBe('3 items')
    expect(parseYields('Makes 3')).toBe('3 items')
  })
})

describe('mostSpecificYield', () => {
  it('prefers a later text that says more about the same quantity', () => {
    expect(mostSpecificYield(['4', '4-6'])).toBe('4-6')
    expect(mostSpecificYield(['28', '28-32 cookies'])).toBe('28-32 cookies')
    expect(mostSpecificYield(['9', '9 rice balls'])).toBe('9 rice balls')
    expect(mostSpecificYield(['4 servings', '4-6 servings'])).toBe('4-6 servings')
  })

  it('keeps the first text otherwise', () => {
    expect(mostSpecificYield(['20', '2 pies'])).toBe('20')
    expect(mostSpecificYield(['4 servings', '4 cups'])).toBe('4 servings')
    expect(mostSpecificYield(['4-6', '4 servings'])).toBe('4-6')
    expect(mostSpecificYield(['Makes a batch', '12'])).toBe('Makes a batch')
    expect(mostSpecificYield([])).toBeUndefined()
  })
})
