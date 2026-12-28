/*******************************************************************************
 * Utility functions for common parsing tasks
 ******************************************************************************/
import { parse as parseDuration, toSeconds } from 'iso8601-duration'

import { DURATION_WORDS } from '@/languages/durations'
import { wordPattern } from '@/languages/word-pattern'

import { AMOUNT_RANGE, asciiFractions, parseAmount } from './amounts'
import { numbersInEnglish } from './numbers'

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

const DURATION_JOINERS = wordPattern(DURATION_WORDS.flatMap(({ joiners = [] }) => joiners))

/** A half of the unit before it, as in "1 hour and a half" or "1 heure et demie". */
const AND_A_HALF = `(?<half> ${DURATION_JOINERS} ${wordPattern(DURATION_WORDS.flatMap(({ halves = [] }) => halves))}(?!\\p{L}))?`

// The lookbehind starts each match at the first digit of a number and never
// right after a `/` or a separator, so a denominator or the end of "1,2,30"
// is not read as the amount, and a long number is scanned once rather than
// once per digit (linear, not quadratic, on untrusted page input).
const DURATION_PATTERN = new RegExp(
  `(?<![\\d/]|\\d[.,])${AMOUNT_RANGE}\\s*${DURATION_UNIT}${AND_A_HALF}`,
  'gu',
)

/** Minutes written after the hours without a unit: the "30" in "1h30". */
const BARE_MINUTES = new RegExp(
  `(\\d\\s*${wordPattern(DURATION_WORDS.flatMap(({ hours = [] }) => hours))})\\s*([0-5]\\d)\\s*$`,
  'u',
)

/**
 * A number, or a unit name without one as in "an hour", so the text around an
 * amount holds more time that we can't read. "time" is left out: it is an hour
 * in Danish and Norwegian, but far more often part of an English label. So are
 * symbols such as "d", which mean a unit only after a number: "d'attente".
 */
const UNREAD_TIME = new RegExp(
  `\\p{N}|(?<!\\p{L})${wordPattern([...UNIT_MINUTES.keys()].filter((name) => name.length > 1 && name !== 'time'))}(?!\\p{L})`,
  'u',
)

/** All that can stand between two amounts that add up, as in "1 hour and 15 minutes". */
const DURATION_JOINER = new RegExp(`^(?:[\\s.,+&]|${DURATION_JOINERS}(?!\\p{L}))*$`, 'u')

/**
 * Reads a written duration. Words around it are ignored: "45 minutes, plus
 * chilling" is 45, the least it takes, because the rest can't be measured.
 * Returns `null` when the text holds another time that we can't read, since
 * the part we know would not be the time the page states.
 */
function parseHumanDurationMinutes(value: string, language?: string | null): number | null {
  const text = normalizeString(asciiFractions(numbersInEnglish(value, language)))
    .toLowerCase()
    .replace(BARE_MINUTES, '$1 $2 min')

  let totalMinutes = 0
  let end = 0

  for (const match of text.matchAll(DURATION_PATTERN)) {
    const { lower = '0', amount = '', unit = '', half } = match.groups ?? {}
    const textBefore = text.slice(end, match.index)
    const isUnderstood =
      end === 0 ? !UNREAD_TIME.test(textBefore) : DURATION_JOINER.test(textBefore)

    const quantity = parseAmount(amount)

    // A range such as "30-40 minutes" counts as its longer end.
    if (!isUnderstood || parseAmount(lower) > quantity) {
      return null
    }

    totalMinutes += (quantity + (half ? 0.5 : 0)) * (UNIT_MINUTES.get(unit) ?? Number.NaN)
    end = match.index + match[0].length
  }

  const isRead = end > 0 && Number.isFinite(totalMinutes) && !UNREAD_TIME.test(text.slice(end))

  return isRead ? Math.round(totalMinutes) : null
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
 * when the value holds no time, or one that can only partly be read, and on
 * negative ISO 8601 durations.
 *
 * @param value The duration text
 * @param language The language it is written in, which settles a number such
 *   as `1.440`. Without one it is read as English
 *
 * @TODO Implement [Temporal.Duration](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/Duration) once it lands.
 */
export function parseMinutes(value: string, language?: string | null) {
  if (NEGATIVE_ISO_DURATION.test(value)) {
    throw new RangeError(`Negative duration: ${value}`)
  }

  if (ISO_DURATION.test(value)) {
    return Math.round(toSeconds(parseDuration(value)) / 60)
  }

  const minutes = parseHumanDurationMinutes(value, language)

  if (minutes === null) {
    throw new RangeError(`invalid duration: ${value}`)
  }

  return minutes
}
