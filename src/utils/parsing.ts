/*******************************************************************************
 * Utility functions for common parsing tasks
 ******************************************************************************/
import { parse as parseDuration, toSeconds } from 'iso8601-duration'

import { DURATION_WORDS } from '@/languages/durations'
import { wordPattern } from '@/languages/word-pattern'

/**
 * Invisible characters that carry no meaning in recipe text: the zero-width
 * space, the byte order mark, and the soft hyphen, a line-break hint that
 * German sites put inside long words ("Berg\u00adkäse"). Joiners (U+200C,
 * U+200D) are kept because they matter in emoji sequences and some scripts.
 */
const INVISIBLE_CHARACTERS = /[\u00ad\u200b\ufeff]/g

export function normalizeString(str: string | null | undefined): string {
  return (
    str
      ?.replace(INVISIBLE_CHARACTERS, '')
      .trim()
      // collapse all whitespace to single spaces
      .replace(/\s+/g, ' ')
      // remove any space(s) immediately before a comma
      .replace(/\s+,/g, ',') ?? ''
  )
}

/**
 * A primary language subtag of two or three letters, then any subtags for
 * script, region or variant: "en", "en-US", "pt-br", "zh-Hant-TW".
 */
const LANGUAGE_TAG = /^[a-z]{2,3}(?:-[a-z0-9]{1,8})*$/i

/**
 * The value as a BCP 47 language tag, or `null` when it isn't shaped like one
 * (a language name such as "English", a lone letter, or nothing). A POSIX
 * locale's underscore, as in "en_US", is read as the tag's hyphen.
 *
 * @param value A declared language, such as an `<html lang>` attribute
 */
export function languageTag(value: string | null | undefined): string | null {
  const tag = normalizeString(value).replaceAll('_', '-')

  return LANGUAGE_TAG.test(tag) ? tag : null
}

export function stripLeadingBullet(value: string): string {
  return normalizeString(value.replace(/^[\u2022\u25aa*-]\s*/, ''))
}

export function splitToList(value: string, separator: string | RegExp): string[] {
  if (!value) return []

  const items: string[] = []

  for (const item of value.split(separator)) {
    const str = normalizeString(item)

    if (str) {
      items.push(str)
    }
  }

  return items
}

/** Every language's duration unit names, e.g. "minuti" or "minuter", with their length in minutes. */
const UNIT_MINUTES: ReadonlyMap<string, number> = new Map(
  DURATION_WORDS.flatMap(({ days = [], hours = [], minutes = [], seconds = [] }) => [
    ...days.map((name) => [name, 24 * 60] as const),
    ...hours.map((name) => [name, 60] as const),
    ...minutes.map((name) => [name, 1] as const),
    ...seconds.map((name) => [name, 1 / 60] as const),
  ]),
)

// An amount is a whole number with an optional decimal part (`1.5`, `1,5`),
// mixed fraction (`1 1/2`), or plain fraction (`1/2`). The lookbehind
// starts each match at the first digit of a number and never right after a
// `/`, so a denominator is not read as the amount, and a long run of digits
// is scanned once rather than once per digit (linear, not quadratic, on
// untrusted page input).
const DURATION_PATTERN = new RegExp(
  `(?<![\\d/])(?<whole>\\d+)(?:(?<decimal>[.,]\\d+)|\\s+(?<numerator>\\d+)/(?<mixedDenominator>\\d+)|/(?<denominator>\\d+))?\\s*(?<unit>${wordPattern(UNIT_MINUTES.keys())})(?![\\p{L}])`,
  'gu',
)

/** Unicode vulgar fractions, `¼ ½ ¾` and `⅐` through `⅞`. */
const VULGAR_FRACTIONS = /[¼-¾⅐-⅞]/g

/**
 * Rewrites vulgar fractions and the fraction slash as ASCII, so `1½` and
 * `1 ½` both become `1 1/2`. Only the fraction characters are decomposed;
 * NFKD on the whole string would split accented unit names such as "días".
 */
function asciiFractions(value: string): string {
  return value
    .replace(VULGAR_FRACTIONS, (fraction) => ` ${fraction.normalize('NFKD')}`)
    .replace(/⁄/g, '/')
}

function parseAmount({
  whole = '',
  decimal,
  numerator,
  mixedDenominator,
  denominator,
}: Partial<Record<string, string>>): number {
  if (decimal !== undefined) {
    return Number.parseFloat(`${whole}${decimal.replace(',', '.')}`)
  }

  if (numerator !== undefined && mixedDenominator !== undefined) {
    return Number(whole) + Number(numerator) / Number(mixedDenominator)
  }

  if (denominator !== undefined) {
    return Number(whole) / Number(denominator)
  }

  return Number(whole)
}

function parseHumanDurationMinutes(value: string): number | null {
  const normalized = normalizeString(asciiFractions(value)).toLowerCase()

  if (!normalized) {
    return null
  }

  const matches = Array.from(normalized.matchAll(DURATION_PATTERN))

  if (matches.length === 0) {
    return null
  }

  let totalMinutes = 0

  for (const { groups = {} } of matches) {
    const amount = parseAmount(groups)
    const minutes = UNIT_MINUTES.get(groups.unit ?? '')

    // Finite rules out NaN and a zero denominator such as "1/0 hours".
    if (Number.isFinite(amount) && minutes !== undefined) {
      totalMinutes += amount * minutes
    }
  }

  return totalMinutes > 0 ? Math.round(totalMinutes) : 0
}

/**
 * An ISO 8601 duration with a minus sign, such as WP Recipe Maker's
 * `PT-471406H28M55S`. The ISO parser rejects it, and the human-readable
 * fallback would read its parts while dropping the sign.
 */
const NEGATIVE_ISO_DURATION = /^\s*(?:-P|P[\dT]\S*-)/i

/**
 * Converts an ISO 8601 or human-readable duration to whole minutes. Throws
 * when the value cannot be read, including negative ISO 8601 durations.
 *
 * @TODO Implement [Temporal.Duration](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/Duration) once it lands.
 */
export function parseMinutes(value: string) {
  if (NEGATIVE_ISO_DURATION.test(value)) {
    throw new RangeError(`Negative duration: ${value}`)
  }

  try {
    const duration = parseDuration(value)
    const totalSeconds = toSeconds(duration)
    return Math.round(totalSeconds / 60)
  } catch (error) {
    const humanDurationMinutes = parseHumanDurationMinutes(value)

    if (humanDurationMinutes !== null) {
      return humanDurationMinutes
    }

    throw error
  }
}
