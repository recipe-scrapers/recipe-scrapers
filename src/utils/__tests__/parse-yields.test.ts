import { describe, expect, it } from 'bun:test'

import { parseYields, readYield, scaleYield } from '../parse-yields'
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
    expect(parseYields('4 or 5 servings')).toBe('4-5 servings')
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
    '4 pers.',
    '4 generous servings',
    '4 adult servings',
    '4 main course servings',
    '4 3/4-cup servings',
    '4 1-cup servings',
  ])('reads "%s" as servings', (text) => {
    expect(parseYields(text)).toBe('4 servings')
  })

  it.each([
    '1 lasagne for six people',
    '1 tarte pour six personnes',
    '1 Kuchen f\u00fcr zw\u00f6lf Personen',
    '1 g\u00e2teau de six parts',
    '1 lasagne serves six people',
    '3 bowls or two servings',
    '3 bowls and two servings',
  ])('does not count the servings in "%s" by its number', (text) => {
    expect(parseYields(text)).toBe(text)
    expect(readYield(text)?.kind).toBeNull()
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
    '4 burgers per person',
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
    expect(parseYields('1 \u00bd cups')).toBe('1 1/2 cups')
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

describe('readYield', () => {
  it('reads the quantity and what it counts', () => {
    expect(readYield('4 servings')).toEqual({
      quantity: 4,
      upperQuantity: null,
      kind: 'servings',
      unit: 'servings',
    })
    expect(readYield('4-6 personen')).toEqual({
      quantity: 4,
      upperQuantity: 6,
      kind: 'servings',
      unit: 'servings',
    })
    expect(readYield('24 cookies')).toEqual({
      quantity: 24,
      upperQuantity: null,
      kind: 'items',
      unit: 'cookies',
    })
    expect(readYield('1 1/2 cups')).toEqual({
      quantity: 1.5,
      upperQuantity: null,
      kind: 'measure',
      unit: 'cups',
    })
  })

  it('reads a bare number as servings', () => {
    expect(readYield('4')).toEqual({
      quantity: 4,
      upperQuantity: null,
      kind: 'servings',
      unit: 'servings',
    })
  })

  it('counts a dozen as 12 items', () => {
    expect(readYield('2-3 dozen cookies')).toEqual({
      quantity: 24,
      upperQuantity: 36,
      kind: 'items',
      unit: 'items',
    })
  })

  it('has no kind when the unit is not recognized', () => {
    expect(readYield('9 rice balls')).toEqual({
      quantity: 9,
      upperQuantity: null,
      kind: null,
      unit: 'rice balls',
    })
  })

  it('returns the words for what the quantity counts', () => {
    expect(readYield('1 cookie')?.unit).toBe('cookie')
    expect(readYield('12 pezzi')?.unit).toBe('items')
    expect(readYield('Makes 6 burgers')?.unit).toBe('burgers')
    expect(readYield('14 Pizza (12 servings)')?.unit).toBe('Pizza')
    expect(readYield('9 large or 16 small brownies')?.unit).toBeNull()
  })

  it.each(['16 oz', '500 ml', '750 g di crema pasticcera', '1 kg', '2 lbs', '4 tbsp', '2 litres'])(
    'reads "%s" as a measure, keeping its wording',
    (text) => {
      expect(readYield(text)?.kind).toBe('measure')
      expect(parseYields(text)).toBe(text)
    },
  )

  it('does not read a pan size as a quantity', () => {
    expect(readYield('9x13 pan')).toBeNull()
    expect(readYield('8 \u00d7 8 inch pan')).toBeNull()
  })

  it('returns null without a number it can read', () => {
    for (const text of [
      '',
      'Makes a batch',
      '1,2,3 cookies',
      '6-4 servings',
      '1/0 cups',
      '12-inch pizza',
    ]) {
      expect(readYield(text)).toBeNull()
    }
  })

  it.each(['4-6 servings', '12 items', '2 dozen', '5 cups (about 120 crackers)', '9 rice balls'])(
    'reads "%s" the same after parseYields',
    (text) => {
      expect(readYield(parseYields(text))).toEqual(readYield(text))
    },
  )
})

describe('mostSpecificYield', () => {
  it('prefers a later text that says more about the same quantity', () => {
    expect(mostSpecificYield(['4', '4-6'])).toBe('4-6')
    expect(mostSpecificYield(['28', '28-32 cookies'])).toBe('28-32 cookies')
    expect(mostSpecificYield(['9', '9 rice balls'])).toBe('9 rice balls')
    expect(mostSpecificYield(['4 servings', '4-6 servings'])).toBe('4-6 servings')
    expect(mostSpecificYield(['4 servings', '4-6'])).toBe('4-6')
  })

  it('keeps the first text otherwise', () => {
    expect(mostSpecificYield(['20', '2 pies'])).toBe('20')
    expect(mostSpecificYield(['8', '8x8 pan'])).toBe('8')
    expect(mostSpecificYield(['4 servings', '4 cups'])).toBe('4 servings')
    expect(mostSpecificYield(['4-6', '4 servings'])).toBe('4-6')
    expect(mostSpecificYield(['Makes a batch', '12'])).toBe('Makes a batch')
    expect(mostSpecificYield([])).toBeUndefined()
  })
})

describe('scaleYield', () => {
  it.each([
    ['4 servings', 2, '8 servings'],
    ['4-6 servings', 1.5, '6-9 servings'],
    ['28-32 cookies', 2, '56-64 cookies'],
    ['1 loaf', 2, '2 loaves'],
    ['1 recipe', 2, '2 recipes'],
    ['2 loaves', 0.5, '1 loaf'],
    ['1 1/2 cups', 2, '3 cups'],
    ['1/2 cup', 2, '1 cup'],
    ['1 cup', 0.5, '1/2 cup'],
    ['1 cup', 1 / 3, '1/3 cup'],
    ['2.5 liters', 3, '7.5 liters'],
    ['2 dozen', 2, '4 dozen'],
    ['4 Portionen', 2, '8 servings'],
    ['4', 2, '8 servings'],
  ])('scales "%s" by %d', (text, factor, expected) => {
    expect(scaleYield(text, factor)).toBe(expected)
  })

  it('keeps the words of a unit it does not recognize', () => {
    expect(scaleYield('9 rice balls', 2)).toBe('18 rice balls')
    expect(scaleYield('Makes 6 burritos', 2)).toBe('12 burritos')
    expect(scaleYield('Makes enough for 2 pizzas', 2)).toBe('Makes enough for 4 pizzas')
    expect(scaleYield('750 g di crema pasticcera', 2)).toBe('1500 g di crema pasticcera')
  })

  it('drops a remark whose number would no longer be true', () => {
    expect(scaleYield('24 cookies (2 dozen)', 2)).toBe('48 cookies')
    expect(scaleYield('14 Pizza (12 servings)', 2)).toBe('28 Pizza')
    expect(scaleYield('4 cups (packed)', 2)).toBe('8 cups (packed)')
  })

  it.each([
    'Makes a batch',
    '1,2,3 cookies',
    '9x13 pan',
    '12-inch pizza',
    '9 large or 16 small brownies',
    '4 as a main, 8 as a side',
  ])('returns null for "%s"', (text) => {
    expect(scaleYield(text, 2)).toBeNull()
  })

  it('returns what parseYields does for a factor of 1', () => {
    expect(scaleYield('24 cookies (2 dozen)', 1)).toBe('24 cookies (2 dozen)')
  })

  it.each([
    ['28-32 cookies', 29 / 28, '29-33 cookies'],
    ['4-6 servings', 5 / 4, '5-8 servings'],
    ['9 rice balls', 10 / 9, '10 rice balls'],
    ['4-5 servings', 1 / 4, '1 serving'],
    ['1 loaf', 1 / 4, '1 loaf'],
    ['2 dozen', 29 / 24, '29 items'],
    ['2 dozen', 1.5, '3 dozen'],
    ['3 cups', 1.5, '4 1/2 cups'],
    ['750 g', 0.5, '375 g'],
  ])('scales "%s" by %d to whole numbers, except measures', (text, factor, expected) => {
    expect(scaleYield(text, factor, { wholeNumbers: true })).toBe(expected)
  })

  it('rejects a factor that is not a positive number', () => {
    for (const factor of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => scaleYield('4 servings', factor)).toThrow(RangeError)
    }
  })

  it.each([
    ['1,000 cookies', 2, '2000 cookies'],
    ['1,5 cups', 2, '3 cups'],
  ])('scales "%s" by %d', (text, factor, scaled) => {
    expect(scaleYield(text, factor)).toBe(scaled)
  })

  it('reads a number in the given language', () => {
    expect(scaleYield('1.200 Portionen', 2, { language: 'de' })).toBe('2400 servings')
    expect(scaleYield('1.200 g Teig', 1, { language: 'de' })).toBe('1200 g Teig')
  })

  it('scales long input in linear time', () => {
    const started = performance.now()

    scaleYield('1,'.repeat(100_000), 2)
    scaleYield('1.234'.repeat(50_000), 2)

    scaleYield(`4 x${'('.repeat(200_000)}`, 2)
    scaleYield(`4 x${'(1'.repeat(100_000)}`, 2)
    scaleYield(`4 x${' '.repeat(200_000)}y`, 2)
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('yields in another language', () => {
  it.each([
    ['1.234 Portionen', '1234 servings', 1234],
    ['1,234 Portionen', '1.234 servings', 1.234],
    ['1.000-1.200 Portionen', '1000-1200 servings', 1000],
    ['1.200 g Teig', '1200 g Teig', 1200],
    ['1.000 bis 1.200 g Teig', '1000 bis 1200 g Teig', 1000],
    ['1,5 l Suppe', '1,5 l Suppe', 1.5],
    ['1.200 g Teig (ca. 1.500 Stück)', '1200 g Teig (ca. 1500 Stück)', 1200],
    ['1.200 Kekse oder 2.400 kleine', '1200 Kekse oder 2400 kleine', 1200],
    ['5 cups (about 1.200 crackers)', '5 cups (about 1200 crackers)', 5],
    ['ca.1.200 Kekse', 'ca.1200 Kekse', 1200],
  ])('writes "%s" so that it reads the same without the language', (text, yields, quantity) => {
    expect(parseYields(text, 'de')).toBe(yields)
    expect(readYield(text, 'de')?.quantity).toBe(quantity)
    expect(readYield(yields)?.quantity).toBe(quantity)
  })

  it('reads a number as English without a language', () => {
    expect(parseYields('1,200 servings')).toBe('1,200 servings')
    expect(readYield('1,200 servings')?.quantity).toBe(1200)
    expect(readYield('1.234 l')?.quantity).toBe(1.234)
  })
})

describe('yields that count children apart', () => {
  it.each([
    '4 people and 2 kids',
    '4 people and 2 small children',
    'Serves 2 adults and 2 children',
    'Serves 4 adults or 8 kids',
    '2 adult portions and 2 child portions',
    '2 adults and a child',
    '2 Personen und 1 Kind',
    '2 Personen und ein Kind',
    '2 personen en 2 kinderen',
    '2 personnes et 2 enfants',
    '2 personnes et un enfant',
    '2 persone e 2 bambini',
    '2 personas y 2 niños',
    '2 pessoas e 2 crianças',
    '4 personer och 2 barn',
    '2 personer og 2 børn',
    '4 annosta ja 2 lasta',
    '2 osoby a 2 deti',
    '2 người, 2 trẻ em',
    '2 người và một em bé',
  ])('keeps the wording of "%s" and does not scale it', (value) => {
    expect(parseYields(value)).toBe(value)
    expect(readYield(value)).toMatchObject({ kind: null, unit: null })
    expect(scaleYield(value, 2)).toBeNull()
  })

  it.each([
    ['4 servings, 2 cups each', '4 servings'],
    ['4 servings, 1 cup for kids', '4 servings'],
    ['4 servings, 2 kidney beans each', '4 servings'],
    ['4 servings for kids', '4 servings'],
    ['Serves 4 children', '4 servings'],
    ['4 portions enfant', '4 servings'],
    // Both numbers are about the same dish.
    ['Serves 4 (or 6 kids)', '4 servings'],
    ['4 Personen (davon 2 Kinder)', '4 servings'],
    ['24 cookies for 12 kids', '24 cookies'],
  ])('still reads "%s"', (value, expected) => {
    expect(parseYields(value)).toBe(expected)
  })
})

describe('Japanese yields', () => {
  it.each([
    '4人分',
    '4人前',
    '4人分くらい',
    '4人分ぐらい',
    '4人分ほど',
    '4人分前後',
    '4人分弱',
    '4人分強',
    '4人分\uff08一皿\uff09',
  ])('reads "%s" as servings', (text) => {
    expect(parseYields(text)).toBe('4 servings')
  })
})

describe('Chinese yields', () => {
  it.each([
    ['4人份', '4 servings'],
    ['4人', '4 servings'],
    ['2份', '2 servings'],
    ['\uff14人份', '4 servings'],
    ['3-4人份', '3-4 servings'],
    ['3\uff5e4人份', '3-4 servings'],
    ['3到4人份', '3-4 servings'],
    ['约4人份', '4 servings'],
    ['份量\uff1a4人份', '4 servings'],
    ['可供4人食用', '4 servings'],
    ['4个人', '4 servings'],
    ['3\uff0d4人份', '3-4 servings'],
    ['4人份\uff08约500克\uff09', '4 servings'],
    ['4人份\uff08一家三口\uff09', '4 servings'],
    ['12个\uff08一盘\uff09', '12 items'],
    ['4人份左右', '4 servings'],
    ['15个左右', '15 items'],
    ['3-4人份上下\uff08一锅\uff09', '3-4 servings'],
    ['6个', '6 items'],
    ['12個', '12 items'],
    ['约12片', '12 items'],
  ])('reads "%s" as "%s"', (text, yields) => {
    expect(parseYields(text)).toBe(yields)
  })

  it.each([
    ['6个蛋挞', 6],
    ['6个左右的蛋挞', 6],
    ['大人2人\uff08一家\uff09・子供1人', 2],
    ['\uff16个蛋挞', 6],
    ['500克', 500],
    ['大人2人・子供1人', 2],
    ['成人2人、儿童1人', 2],
    ['4人~6人', 4],
    ['2個×4', 2],
    ['可供3天食用', 3],
    ['6寸蛋糕1个', undefined],
    ['一个6寸蛋糕', undefined],
  ])('keeps the wording of "%s"', (text, quantity) => {
    expect(parseYields(text)).toBe(text)
    expect(readYield(text)?.quantity).toBe(quantity)
  })

  it('scales a yield that keeps its wording, without a remark it makes untrue', () => {
    expect(scaleYield('6个蛋挞\uff08约500克\uff09', 2)).toBe('12个蛋挞')
    expect(scaleYield('6个蛋挞\uff0f蛋糕', 2)).toBe('12个蛋挞\uff0f蛋糕')
  })

  it('does not scale one of two amounts', () => {
    expect(scaleYield('4人~6人', 2)).toBeNull()
    expect(scaleYield('大人2人・子供1人', 2)).toBeNull()
  })
})

it.each(['1\u00a0200 portions', '1\u202f200 portions'])(
  'reads the thousands of "%s", split by a no-break space',
  (text) => {
    expect(readYield(text)?.quantity).toBe(1200)
    expect(scaleYield(text, 2)).toBe('2400 servings')
    expect(parseYields(text)).toBe('1200 servings')
  },
)
