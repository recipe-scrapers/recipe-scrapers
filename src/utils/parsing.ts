/*******************************************************************************
 * Utility functions for common parsing tasks
 ******************************************************************************/
import { parse as parseDuration, toSeconds } from 'iso8601-duration'

import { DURATION_WORDS } from '@/languages/durations'
import { wordPattern } from '@/languages/word-pattern'

import { AMOUNT_RANGE, asciiFractions, parseAmount } from './amounts'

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

const DURATION_UNIT = `(?<unit>${wordPattern(UNIT_MINUTES.keys())})(?!\\p{L})`

// The lookbehind starts each match at the first digit of a number and never
// right after a `/`, so a denominator is not read as the amount, and a long
// run of digits is scanned once rather than once per digit (linear, not
// quadratic, on untrusted page input).
const DURATION_PATTERN = new RegExp(`(?<![\\d/])${AMOUNT_RANGE}\\s*${DURATION_UNIT}`, 'gu')

/** Minutes written after the hours without a unit: the "30" in "1h30". */
const BARE_MINUTES = new RegExp(
  `(\\d\\s*${wordPattern(DURATION_WORDS.flatMap(({ hours = [] }) => hours))})\\s*([0-5]\\d)\\s*$`,
  'u',
)

/** A label on its own line or before a colon, as in "Total time: 30 min". */
const DURATION_LABEL = /^[^\d:\n]*[:\n]/

/**
 * A unit name before the first number, as in "eine Stunde", so the text there
 * is part of the duration rather than a label. "time" is left out: it is an
 * hour in Danish and Norwegian, but far more often part of an English label.
 */
const SPELLED_OUT_DURATION = new RegExp(
  `(?<!\\p{L})${wordPattern([...UNIT_MINUTES.keys()].filter((name) => name !== 'time'))}(?!\\p{L})`,
  'iu',
)

/** Words and punctuation that can stand around the amounts of a duration. */
const DURATION_FILLER = new RegExp(
  `(?<!\\p{L})${wordPattern(DURATION_WORDS.flatMap(({ fillers = [] }) => fillers))}(?!\\p{L})|[\\s.,+&~]`,
  'gu',
)

/** The `P` or `PT` of an ISO 8601 duration that is otherwise malformed, as in "PT30 minutes". */
const ISO_PREFIX = /^pt?\s*(?=\d)/

/**
 * Reads a written duration. Returns `null` when any part of it is not
 * understood: the sum of the parts we know would be a time the page does not
 * state.
 */
function parseHumanDurationMinutes(value: string): number | null {
  const text = asciiFractions(value).trim()
  const label = DURATION_LABEL.exec(text)?.[0] ?? ''
  const normalized = normalizeString(
    SPELLED_OUT_DURATION.test(label) ? text : text.slice(label.length),
  )
    .toLowerCase()
    .replace(ISO_PREFIX, '')
    .replace(BARE_MINUTES, '$1 $2 min')

  const matches = Array.from(normalized.matchAll(DURATION_PATTERN))
  const rest = normalized.replace(DURATION_PATTERN, ' ').replace(DURATION_FILLER, '')

  if (matches.length === 0 || rest) {
    return null
  }

  let totalMinutes = 0

  for (const { groups = {} } of matches) {
    // A range such as "30-40 minutes" counts as its longer end.
    const amount = parseAmount(groups.amount ?? '')
    const lower = groups.lower === undefined ? 0 : parseAmount(groups.lower)

    if (lower > amount) {
      return null
    }

    totalMinutes += amount * (UNIT_MINUTES.get(groups.unit ?? '') ?? Number.NaN)
  }

  return Number.isFinite(totalMinutes) ? Math.round(totalMinutes) : null
}

/**
 * Text that is an ISO 8601 duration from start to end. The ISO parser stops
 * at the first part it can't read, so it would take "PT1H30" as one hour.
 */
const ISO_DURATION = /^\s*P(?:[\d.,]+[YMWD])*(?:T(?:[\d.,]+[HMS])*)?\s*$/

/**
 * An ISO 8601 duration with a minus sign, such as WP Recipe Maker's
 * `PT-471406H28M55S`. The ISO parser rejects it, and the human-readable
 * fallback could drop the sign.
 */
const NEGATIVE_ISO_DURATION = /^\s*(?:-P|P[\dT]\S*-)/i

/**
 * Converts an ISO 8601 or human-readable duration to whole minutes. Throws
 * when any part of the value cannot be read, and on negative ISO 8601
 * durations.
 *
 * @TODO Implement [Temporal.Duration](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/Duration) once it lands.
 */
export function parseMinutes(value: string) {
  if (NEGATIVE_ISO_DURATION.test(value)) {
    throw new RangeError(`Negative duration: ${value}`)
  }

  if (ISO_DURATION.test(value)) {
    return Math.round(toSeconds(parseDuration(value)) / 60)
  }

  const minutes = parseHumanDurationMinutes(value)

  if (minutes === null) {
    throw new RangeError(`invalid duration: ${value}`)
  }

  return minutes
}
