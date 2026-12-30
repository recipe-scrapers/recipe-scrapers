/*******************************************************************************
 * Utility functions for common parsing tasks
 ******************************************************************************/
import { parse as parseDuration, toSeconds } from 'iso8601-duration'

import { DURATION_WORDS } from '@/languages/durations'
import { wordPattern } from '@/languages/word-pattern'
import {
  asciiPunctuation,
  HAN_NUMERAL,
  isUnspaced,
  WORD_END,
  WORD_START,
} from '@/languages/writing-systems'

import { AMOUNT_RANGE, asciiAmounts, parseAmount } from './amounts'
import { numbersInEnglish } from './numbers'

/**
 * Invisible characters that carry no meaning in recipe text: the zero-width
 * space, the byte order mark, the soft hyphen, a line-break hint that German
 * sites put inside long words ("Berg\u00adkäse"), and the invisible separator
 * (U+2063) that some blogs leave after pasted text. Joiners (U+200C,
 * U+200D) are kept because they matter in emoji sequences and some scripts.
 */
const INVISIBLE_CHARACTERS = /[\u00ad\u200b\u2063\ufeff]/g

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

/**
 * Removes the number a page writes before a step: "1. ", "10- ", "\u2776 ". A
 * number that is an amount ("1.5 cups", "2-3 eggs") stays.
 */
export function stripStepNumber(value: string): string {
  return normalizeString(
    value.replace(/^(?:\d{1,2}(?:[.)](?!\d)|-(?!\s*\d))|[\u2776-\u277f])\s*/, ''),
  )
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
  DURATION_WORDS.flatMap(({ days = [], hours = [], quarters = [], minutes = [], seconds = [] }) => [
    ...days.map((name) => [name, 24 * 60] as const),
    ...hours.map((name) => [name, 60] as const),
    ...quarters.map((name) => [name, 15] as const),
    ...minutes.map((name) => [name, 1] as const),
    ...seconds.map((name) => [name, 1 / 60] as const),
  ]),
)

const ENDINGS = wordPattern(DURATION_WORDS.flatMap(({ endings = [] }) => endings))

/** A half that needs no joiner, as in "1시간 반" or "1 tiếng rưỡi". */
const HALF_AFTER = `\\s?${wordPattern(DURATION_WORDS.flatMap(({ halvesAfter = [] }) => halvesAfter))}`

// Korean attaches a half and an ending to the unit: "1시간반이내".
const DURATION_UNIT = `(?<unit>${wordPattern(UNIT_MINUTES.keys())})(?=(?:${HALF_AFTER})?${ENDINGS}?${WORD_END})`

const JOINERS = DURATION_WORDS.flatMap(({ joiners = [] }) => joiners)

const DURATION_JOINERS = wordPattern(JOINERS)

const HALVES = DURATION_WORDS.flatMap(({ halves = [] }) => halves)

/** A half of the unit before it, as in "1 hour and a half", "1 heure et demie", "1小时半" or "1시간 반". */
const AND_A_HALF = `(?<half> ${DURATION_JOINERS} ${wordPattern(HALVES)}${WORD_END}| ?${wordPattern(JOINERS.filter(isUnspaced))}?${wordPattern(HALVES.filter(isUnspaced))}|${HALF_AFTER}(?=${ENDINGS}?${WORD_END}))?`

/** A half of the unit after it, as in "1个半小时". */
const HALF_BEFORE = `(?:(?<halfBefore>${wordPattern(DURATION_WORDS.flatMap(({ halvesBefore = [] }) => halvesBefore))})\\s*)?`

// The lookbehind starts each match at the first digit of a number and never
// right after a `/` or a separator, so a denominator or the end of "1,2,30"
// is not read as the amount, and a long number is scanned once rather than
// once per digit (linear, not quadratic, on untrusted page input).
const DURATION_PATTERN = new RegExp(
  `(?<![\\d/]|\\d[.,])${AMOUNT_RANGE}\\s*${HALF_BEFORE}${DURATION_UNIT}${AND_A_HALF}`,
  'gu',
)

/** Minutes written after the hours without a unit: the "30" in "1h30". */
const BARE_MINUTES = new RegExp(
  `(\\d\\s*${wordPattern(DURATION_WORDS.flatMap(({ hours = [] }) => hours))})\\s*([0-5]\\d)\\s*$`,
  'u',
)

/** Names of a unit that also label a time: "time" in English, "時間" in Chinese, "시간" in Korean. */
const TIME_LABELS: ReadonlySet<string> = new Set(['time', '時間', '시간'])

/** The Danish and Norwegian "time" after a word that makes it an hour: "en time". */
const DANISH_HOUR = `${WORD_START}(?:en|\u00e9n|halv) time${WORD_END}`

/**
 * A unit name. Left out are names that are more often a label, and symbols such
 * as "d", which mean a unit only after a number: "d'attente".
 */
const UNIT_NAME = `${WORD_START}${wordPattern([...UNIT_MINUTES.keys()].filter((name) => name.length > 1 && !TIME_LABELS.has(name)))}${WORD_END}`

/**
 * An hour or minute after a numeral of its language, as in "한 시간" or
 * "삼십분". The numeral starts a word or follows another unit: the "열" (ten) of
 * "가열시간" (heating time) is not one.
 */
const NUMERAL_TIMES = DURATION_WORDS.flatMap(({ numerals, hours = [], minutes = [] }) => {
  const units = wordPattern([...hours, ...minutes])

  return numerals ? `(?:(?<!\\p{L})|(?<=${units}))${wordPattern(numerals)}+ ?${units}` : []
})

/**
 * A number, or a unit name without one as in "an hour", so the text around an
 * amount holds more time that we can't read. Any name in Chinese characters
 * counts after a number written in them, as in "一天" or "一時間".
 */
const UNREAD_TIME = new RegExp(
  [
    '\\p{N}',
    UNIT_NAME,
    DANISH_HOUR,
    `${HAN_NUMERAL}${wordPattern([...UNIT_MINUTES.keys()].filter(isUnspaced))}`,
    ...NUMERAL_TIMES,
    ...DURATION_WORDS.flatMap(({ spans = [] }) => spans),
  ].join('|'),
  'u',
)

/**
 * What a template without an amount leaves: unit names, the words that join
 * them, and values such as "N/A" or "null". A joiner is never the first word:
 * the Dutch "en" (and) is "one" in the Swedish "en timme".
 */
const EMPTY_TIME_WORDS = new RegExp(
  `${UNIT_NAME}|${WORD_START}(?:(?<=\\S\\s)${DURATION_JOINERS}|n/?a|nan|null|undefined|none)${WORD_END}`,
  'gu',
)

/** All that can stand between two amounts that add up, as in "1 hour and 15 minutes". */
const DURATION_JOINER = new RegExp(`^(?:[\\s.,+&]|${DURATION_JOINERS}${WORD_END})*$`, 'u')

/**
 * Reads a written duration. Words around it are ignored: "45 minutes, plus
 * chilling" is 45, the least it takes, because the rest can't be measured.
 * Returns `null` when the text holds another time that we can't read, since
 * the part we know would not be the time the page states. Amounts add up from
 * the largest unit down, or in any order with a joiner: "30 minutes 30分钟" is
 * one time written twice.
 */
function parseHumanDurationMinutes(value: string, language?: string | null): number | null {
  const text = normalizeString(
    asciiPunctuation(asciiAmounts(numbersInEnglish(value.normalize('NFC'), language))),
  )
    .toLowerCase()
    .replace(BARE_MINUTES, '$1 $2 min')

  let totalMinutes = 0
  let end = 0
  let previousUnit = Number.POSITIVE_INFINITY

  for (const match of text.matchAll(DURATION_PATTERN)) {
    const { lower = '0', amount = '', unit = '', half, halfBefore } = match.groups ?? {}
    const textBefore = text.slice(end, match.index)
    const isUnderstood =
      end === 0 ? !UNREAD_TIME.test(textBefore) : DURATION_JOINER.test(textBefore)

    const quantity = parseAmount(amount)
    const unitMinutes = UNIT_MINUTES.get(unit) ?? Number.NaN
    const isAdded = unitMinutes < previousUnit || /[+&\p{L}]/u.test(textBefore)

    // A range such as "30-40 minutes" counts as its longer end.
    if (!isUnderstood || !isAdded || parseAmount(lower) > quantity) {
      return null
    }

    totalMinutes += (quantity + (half || halfBefore ? 0.5 : 0)) * unitMinutes
    previousUnit = unitMinutes
    end = match.index + match[0].length
  }

  const isRead = end > 0 && Number.isFinite(totalMinutes) && !UNREAD_TIME.test(text.slice(end))

  return isRead ? Math.round(totalMinutes) : null
}

/**
 * Whether a text states a time, even one that `parseMinutes` can't read: it has
 * a number other than zero, or names a unit as in "an hour". A placeholder such
 * as "N/A", "0 minutes" or "null minutes" states none.
 */
export function statesTime(value: string): boolean {
  if (/\p{N}/u.test(value)) return /(?!0)\p{N}/u.test(value)

  const text = normalizeString(value.normalize('NFC'))
    .toLowerCase()
    // An optional plural, as in "hour(s)".
    .replace(/(?<=\p{L})\(\p{L}{1,2}\)/gu, '')

  return UNREAD_TIME.test(text) && /\p{L}/u.test(text.replace(EMPTY_TIME_WORDS, ''))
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

/** An ISO 8601 time whose template left out the amounts it had none for: `PTH30MS`. */
const BLANK_ISO_PARTS = /^\s*PT(?=\D*\d)(?:[\d.,]*[HMS])+\s*$/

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

  const filled = BLANK_ISO_PARTS.test(value) ? value.replace(/(?<=\D)[HMS]/g, '') : value

  if (ISO_DURATION.test(filled)) {
    return Math.round(toSeconds(parseDuration(filled)) / 60)
  }

  const minutes = parseHumanDurationMinutes(value, language)

  if (minutes === null) {
    throw new RangeError(`invalid duration: ${value}`)
  }

  return minutes
}
