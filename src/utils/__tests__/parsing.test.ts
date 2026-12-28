import { describe, expect, it } from 'bun:test'

import {
  languageTag,
  normalizeString,
  parseMinutes,
  splitToList,
  stripLeadingBullet,
} from '../parsing'

describe('normalizeString', () => {
  it('trims leading and trailing whitespace', () => {
    expect(normalizeString('  hello world  ')).toBe('hello world')
  })

  it('collapses multiple whitespace characters into single spaces', () => {
    expect(normalizeString('foo   bar\tbaz\nqux')).toBe('foo bar baz qux')
  })

  it('returns empty string for null or undefined', () => {
    expect(normalizeString(null)).toBe('')
    expect(normalizeString(undefined)).toBe('')
  })

  it('returns empty string for input that becomes empty after trim', () => {
    expect(normalizeString('    ')).toBe('')
  })

  it('removes zero-width spaces and byte order marks', () => {
    expect(normalizeString('\u200b1 xícara de arroz')).toBe('1 xícara de arroz')
    expect(normalizeString('\ufeffsalt to\u200b taste')).toBe('salt to taste')
    expect(normalizeString('\u200b \u200b')).toBe('')
  })

  it('removes soft hyphens', () => {
    expect(normalizeString('Berg\u00adkäse und Frisch\u00adkäse')).toBe('Bergkäse und Frischkäse')
  })

  it('keeps zero-width joiners used in emoji sequences', () => {
    expect(normalizeString('chef 👨\u200d🍳')).toBe('chef 👨\u200d🍳')
  })
})

describe('splitToList', () => {
  it('returns empty array for empty input', () => {
    expect(splitToList('', ',')).toEqual([])
  })

  it('splits by comma and trims items', () => {
    const input = ' apple, banana ,  cherry ,,  '
    expect(splitToList(input, ',')).toEqual(['apple', 'banana', 'cherry'])
  })

  it('splits by custom separator', () => {
    const input = 'one|two| three | |four'
    expect(splitToList(input, '|')).toEqual(['one', 'two', 'three', 'four'])
  })

  it('ignores items that normalize to empty strings', () => {
    const input = 'a,, ,b'
    expect(splitToList(input, ',')).toEqual(['a', 'b'])
  })
})

describe('stripLeadingBullet', () => {
  it('removes common leading bullet markers', () => {
    expect(stripLeadingBullet('\u25aa 1 cup flour')).toBe('1 cup flour')
    expect(stripLeadingBullet('\u2022 1 cup flour')).toBe('1 cup flour')
    expect(stripLeadingBullet('* 1 cup flour')).toBe('1 cup flour')
    expect(stripLeadingBullet('- 1 cup flour')).toBe('1 cup flour')
  })

  it('leaves non-bulleted values normalized', () => {
    expect(stripLeadingBullet('  1   cup flour  ')).toBe('1 cup flour')
  })
})

describe('parseMinutes', () => {
  it('parses hours and minutes', () => {
    expect(parseMinutes('PT1H30M')).toBe(90)
  })

  it('parses only minutes', () => {
    expect(parseMinutes('PT45M')).toBe(45)
  })

  it('parses only seconds and rounds to minutes', () => {
    expect(parseMinutes('PT90S')).toBe(2)
  })

  it('parses hours only', () => {
    expect(parseMinutes('PT2H')).toBe(120)
  })

  it('parses days and hours', () => {
    // 1 day = 24h, +2h = 26h -> 1560 minutes
    expect(parseMinutes('P1DT2H')).toBe(1560)
  })

  it('rejects negative ISO 8601 durations instead of dropping the sign', () => {
    expect(() => parseMinutes('PT-471406H28M55S')).toThrow()
    expect(() => parseMinutes('-PT5M')).toThrow()
  })

  it('parses human-readable minutes', () => {
    expect(parseMinutes('Cooks in 15 M')).toBe(15)
  })

  it('parses human-readable mixed units', () => {
    expect(parseMinutes('1 hour 30 minutes')).toBe(90)
  })

  it('parses human-readable durations in other European languages', () => {
    expect(parseMinutes('35 minuti')).toBe(35)
    expect(parseMinutes('Tillagningstid\n   30 minuter')).toBe(30)
    expect(parseMinutes('2 heures 120 secondes')).toBe(122)
    expect(parseMinutes('1 Stunde 15 Minuten')).toBe(75)
    expect(parseMinutes('1,5 timer')).toBe(90)
    expect(parseMinutes('2 horas')).toBe(120)
    expect(parseMinutes('1 heure 10 minutes')).toBe(70)
    expect(parseMinutes('45 minuten')).toBe(45)
  })

  it('parses human-readable fractional amounts', () => {
    expect(parseMinutes('1/2 hour')).toBe(30)
    expect(parseMinutes('1 1/2 hours')).toBe(90)
    expect(parseMinutes('2 1/2 hrs')).toBe(150)
    expect(parseMinutes('1.5 hours')).toBe(90)
  })

  it('parses vulgar fractions with or without a space after the whole number', () => {
    expect(parseMinutes('1½ hours')).toBe(90)
    expect(parseMinutes('1 ½ hours')).toBe(90)
    expect(parseMinutes('½ hour')).toBe(30)
    expect(parseMinutes('¾ hour')).toBe(45)
    expect(parseMinutes('1⁄2 hour')).toBe(30)
  })

  it('never reads a denominator as the amount', () => {
    expect(() => parseMinutes('1/2 cup, then 2/3 hours')).toThrow('invalid duration')
    expect(() => parseMinutes('1/0 hours')).toThrow('invalid duration')
  })

  it('parses long unit-less input in linear time', () => {
    const started = performance.now()

    expect(() => parseMinutes('1'.repeat(200_000))).toThrow('invalid duration')
    expect(() => parseMinutes('1/'.repeat(100_000))).toThrow('invalid duration')
    expect(() => parseMinutes('1 '.repeat(100_000))).toThrow('invalid duration')
    expect(() => parseMinutes('1-'.repeat(100_000))).toThrow('invalid duration')
    expect(() => parseMinutes('1,'.repeat(100_000))).toThrow('invalid duration')
    expect(() => parseMinutes('1.234'.repeat(50_000))).toThrow('invalid duration')
    expect(() => parseMinutes('1h'.repeat(100_000))).not.toThrow()
    expect(parseMinutes(`1h${' plus chilling'.repeat(20_000)}`)).toBe(60)
    expect(parseMinutes(`${'cooks in '.repeat(20_000)}1h`)).toBe(60)
    expect(() => parseMinutes(`1${' '.repeat(200_000)}x`)).toThrow('invalid duration')
    expect(performance.now() - started).toBeLessThan(1000)
  })

  it('does not read a unit out of a longer word', () => {
    expect(() => parseMinutes('serves 4 people')).toThrow('invalid duration')
  })

  it.each([
    '1 t 30 min',
    '1\u5c0f\u665230min',
    '30\u5206\u949f',
    '10 minutes, then 2 more',
    '45 minutes plus an hour',
    'half an hour and 10 minutes',
    '1 hr total, 20 min active',
    '1 hour (60 minutes)',
    '10 20 min',
    '40-30 minutes',
    '1 hour to 90 minutes',
    'eine Stunde\n30 Minuten',
    'PT1H30X',
    "mezz'ora e 10 minuti",
    '1 hour and half an hour',
    '1 hour and a half day',
  ])('rejects "%s", which it only partly understands', (value) => {
    expect(() => parseMinutes(value)).toThrow('invalid duration')
  })

  it('reads an ambiguous number in the given language, or else as English', () => {
    expect(parseMinutes('1.440 Minuten', 'de')).toBe(1440)
    expect(parseMinutes('1,440 minutes')).toBe(1440)
    expect(parseMinutes('1,125 Stunden', 'de')).toBe(68)
    expect(parseMinutes('1.125 hours')).toBe(68)
    expect(parseMinutes('PT1.125H', 'de')).toBe(68)
    expect(() => parseMinutes('1,2,30 min')).toThrow('invalid duration')
  })

  it('reads minutes written after the hours without a unit', () => {
    expect(parseMinutes('1h30')).toBe(90)
    expect(parseMinutes('1 h 05')).toBe(65)
    expect(parseMinutes('PT1H30')).toBe(90)
  })

  it('reads the longer end of a range', () => {
    expect(parseMinutes('30-40 minutes')).toBe(40)
    expect(parseMinutes('1 to 1 1/2 hours')).toBe(90)
    expect(parseMinutes('30 bis 40 Minuten')).toBe(40)
    expect(parseMinutes('1-1/2 hours')).toBe(90)
  })

  it.each([
    ['45 minutes, plus chilling', 45],
    ['1 hour (plus chilling)', 60],
    ['Overnight plus 30 min', 30],
    ['15 minutes prep', 15],
    ['30 minutes active', 30],
    ['1 hour 15 minutes total', 75],
    ['up to 1 hour', 60],
    ['under 30 minutes', 30],
    ['30 minutes or less', 30],
    ['30 or 40 minutes', 40],
    ["30 minutes d'attente", 30],
    ['30 minutes d\u2019attente', 30],
    ["30 minutes (Grandma's way)", 30],
    ['30 Minuten (s. Tipp)', 30],
    ['30 minutos, dificultad media', 30],
  ])('ignores words that hold no time in "%s"', (value, minutes) => {
    expect(parseMinutes(value)).toBe(minutes)
  })

  it.each([
    ['1 hour and a half', 90],
    ['1 heure et demie', 90],
    ['2 ore e mezza', 150],
    ['1 hora y media', 90],
    ['1 hora e meia', 90],
    ['1 timme och en halv', 90],
    ['1 hour and a half, plus chilling', 90],
    ['1 day and a half', 2160],
  ])('reads the half in "%s"', (value, minutes) => {
    expect(parseMinutes(value)).toBe(minutes)
  })

  it('allows labels and words that do not change the amount', () => {
    expect(parseMinutes('Total time: 1 hour and 15 minutes')).toBe(75)
    expect(parseMinutes('ca. 1 Stunde und 15 Minuten')).toBe(75)
    expect(parseMinutes('about 45 mins.')).toBe(45)
    expect(parseMinutes('Prep Time 10 mins')).toBe(10)
    expect(parseMinutes('Total Time\n 30 min')).toBe(30)
    expect(parseMinutes('PT30 minutes')).toBe(30)
    expect(parseMinutes('1 hour\n15 minutes')).toBe(75)
  })

  it('throws on invalid input', () => {
    expect(() => parseMinutes('')).toThrow('invalid duration')
  })
})

describe('languageTag', () => {
  it('returns a trimmed tag with any script, region or variant subtags', () => {
    for (const tag of ['en', 'en-US', 'pt-br', 'zh-Hant-TW', 'fil']) {
      expect(languageTag(` ${tag} `)).toBe(tag)
    }
  })

  it('reads a POSIX locale underscore as a hyphen', () => {
    expect(languageTag('en_US')).toBe('en-US')
  })

  it('is null for anything not shaped like a language tag', () => {
    for (const value of [undefined, null, '', '  ', 'e', 'English', 'en-']) {
      expect(languageTag(value)).toBeNull()
    }
  })
})
