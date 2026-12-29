import { RANGE_WORDS } from '@/languages/ranges'
import type { YieldUnit, YieldWords } from '@/languages/types'
import { wordPattern } from '@/languages/word-pattern'
import {
  DIGIT,
  HAN_NUMERAL,
  isHangul,
  isUnspaced,
  PARENTHETICAL,
  WORD_END,
} from '@/languages/writing-systems'
import { YIELD_WORDS } from '@/languages/yields'

import { AMOUNT_RANGE, asciiAmounts, parseAmount, VULGAR_FRACTION } from './amounts'
import type { YieldKind, YieldReading } from './parse-yields'

interface YieldWord {
  kind: YieldKind
  /** The English unit to write, when the word is one. */
  unit?: YieldUnit
}

/** A yield split into the parts `parseYields` writes. */
export interface YieldParts extends YieldReading {
  /** The amount or range in ASCII digits, such as "1 1/2" or "4-6". */
  amount: string
  /** How many the amount counts by: 12 for a dozen, otherwise 1. */
  countedBy: number
  /** The English names to write for the unit, or `null` to keep the page's wording. */
  names: YieldUnit | null
  /** Whether a remark in parentheses is kept, as in "5 cups (about 120 crackers)". */
  keepsRemark: boolean
  /** The text before and after the amount. */
  before: string
  after: string
  /** Whether the text is a number and nothing about what it counts. */
  isBare: boolean
}

const SERVING_NAMES: YieldUnit = ['serving', 'servings']
export const ITEM_NAMES: YieldUnit = ['item', 'items']

const words = (group: Exclude<keyof YieldWords, 'itemUnits' | 'measureUnits'>) =>
  YIELD_WORDS.flatMap((language) => language[group] ?? [])

const units = (group: 'itemUnits' | 'measureUnits', kind: YieldKind) =>
  YIELD_WORDS.flatMap((language) => language[group] ?? []).flatMap((unit) =>
    unit.map((name) => [name, { kind, unit }] as const),
  )

const named = (names: readonly string[], kind: YieldKind) =>
  names.map((name) => [name, { kind }] as const)

const YIELD_WORD_MEANINGS: ReadonlyMap<string, YieldWord> = new Map<string, YieldWord>([
  ...units('itemUnits', 'items'),
  ...units('measureUnits', 'measure'),
  ...named([...words('servings'), ...words('serving'), ...words('serves')], 'servings'),
  ...named([...words('items'), ...words('makes')], 'items'),
])

const MEASURE_MEANINGS: ReadonlyMap<string, YieldWord> = new Map(
  named(words('measures'), 'measure'),
)

/**
 * Where a yield's word ends. Stricter than `WORD_END`, because "6个蛋挞" is six
 * egg tarts and not just six items. An "about" may follow: "4人份左右".
 */
const YIELD_WORD_END = `(?=${wordPattern(words('approximations'))}?(?![\\p{L}\\p{N}]))`

const YIELD_WORD = `(?<word>${wordPattern(YIELD_WORD_MEANINGS.keys())})${YIELD_WORD_END}`

// Unanchored, so it starts at the first digit in the text.
const YIELD_AMOUNT = new RegExp(AMOUNT_RANGE, 'iu')

/** The word right after the amount, allowing sizes: "large cookies". */
const WORD_AFTER = new RegExp(
  `^[\\s.:-]*(?:${wordPattern(words('sizes'))}\\s+)*(?<word>${wordPattern([...YIELD_WORD_MEANINGS.keys(), ...MEASURE_MEANINGS.keys(), ...words('partial')])})${YIELD_WORD_END}`,
  'iu',
)

/** Words after which a new amount can start, as in "for six people" or "or two servings". */
const NEW_AMOUNT = wordPattern([...words('connectors'), ...words('serves'), ...RANGE_WORDS.flat()])

/**
 * Servings described in up to three words, as in "generous main course
 * servings". The number of "1 lasagne for six people" counts the lasagne.
 */
const DESCRIBED_SERVINGS = new RegExp(
  `^\\s*(?:(?!${NEW_AMOUNT}(?!\\p{L}))\\p{L}+[\\s-]+){1,3}${wordPattern(words('servings'))}${YIELD_WORD_END}`,
  'iu',
)

/** Children counted apart from the first amount: the "2 kids" of "4 people and 2 kids". */
const CHILDREN = new RegExp(
  `(?:\\d\\s*(?:(?!${NEW_AMOUNT}(?!\\p{L}))\\p{L}+\\s+){0,2}${wordPattern(words('children'))}|(?<!\\p{L})${wordPattern(words('oneChild'))})(?!\\p{L})`,
  'iu',
)

/** The size of each serving: the "3/4-cup" of "8 3/4-cup servings". */
const SERVING_SIZE = new RegExp(
  `(?<=\\d)\\s+\\d+(?:[.,/]\\d+)?-\\p{L}+(?=\\s+${wordPattern(words('servings'))}${YIELD_WORD_END})`,
  'iu',
)

/** Any recognized word before the amount, as in "Cookies: 24". */
const WORDS_BEFORE = new RegExp(`(?<![\\p{L}\\p{N}])${YIELD_WORD}`, 'giu')

const SERVES_BEFORE = new RegExp(`(?<!\\p{L})${wordPattern(words('serves'))}[\\s:]*$`, 'iu')

const REMARK = new RegExp(PARENTHETICAL, 'gu')

/** Whether the text after an amount counts children too, other than in a remark. */
const countsChildren = (after: string): boolean => CHILDREN.test(after.replace(REMARK, ''))

/** What follows a size: a unit of length (`12-inch pizza`, `9" pie`) or a second side (`9x13 pan`). */
const SIZE_AFTER = new RegExp(
  `^[\\s-]*(?:${wordPattern(words('lengths'))}${WORD_END}|["\\u201d\\u2033]|[x\\u00d7]\\s*\\d)`,
  'iu',
)

/** Words that only introduce the number: the "Makes about" of "Makes about 6 burritos". */
const LEAD_IN = new RegExp(
  `^(?:${wordPattern([...words('makes'), ...words('leadIns')])}(?!\\p{L})[\\s.:~]*)+(?=${DIGIT}|${VULGAR_FRACTION})`,
  'iu',
)

/** Removes words that only introduce the number, so "Makes 6 burritos" is "6 burritos". */
export function removeLeadIn(text: string): string {
  return text.replace(LEAD_IN, '')
}

/** A remark between the amount and its unit, as in "2 (9-inch) cakes". */
const LEADING_PARENTHETICAL = new RegExp(`^\\s*${PARENTHETICAL}`, 'u')

/** The "(s)" of "4 serving(s)". */
export const OPTIONAL_PLURAL = /(?<=\p{L})\((?:s|es)\)/giu

const OTHER_AMOUNT = new RegExp(`${DIGIT}|${HAN_NUMERAL}`, 'u')

const DOZEN = 'dozen'

/**
 * Decides what the amount counts from the text on either side of it. Only
 * the word right after the amount is its unit: in "750 g cake" it is not
 * "cake". With no word after it, one before it can say ("Cookies: 24").
 */
function findYieldWord(before: string, after: string): { word?: YieldWord; isBare: boolean } {
  const rest = after.replace(LEADING_PARENTHETICAL, ' ')
  const matchAfter = WORD_AFTER.exec(rest)
  const nameAfter = matchAfter?.groups?.word
  const meaning = (name = '') =>
    YIELD_WORD_MEANINGS.get(name.toLowerCase()) ?? MEASURE_MEANINGS.get(name.toLowerCase())

  // "大人2人・子供1人" counts more people than the first number, but the remark
  // of "4人份（一家三口）" does not.
  if (matchAfter && nameAfter && (isUnspaced(nameAfter) || isHangul(nameAfter))) {
    const others = rest.slice(matchAfter[0].length).replace(REMARK, '')
    if (OTHER_AMOUNT.test(others)) return { isBare: false }
  }

  const word = meaning(nameAfter)

  // A child's portion is not a full serving, so the two can't be added up.
  if ((!word || word.kind === 'servings') && countsChildren(rest)) {
    return { isBare: false }
  }

  if (nameAfter) {
    return { word, isBare: false }
  }

  // "Serves 4 as a main" counts servings whatever the rest says.
  if (SERVES_BEFORE.test(before) || DESCRIBED_SERVINGS.test(rest)) {
    return { word: { kind: 'servings' }, isBare: false }
  }

  // Letters or more numbers that we can't read: an unrecognized unit.
  if (/[\p{L}\p{N}]/u.test(rest)) {
    return { isBare: false }
  }

  const nameBefore = Array.from(before.matchAll(WORDS_BEFORE)).at(-1)?.groups?.word

  // A bare number means servings.
  return nameBefore
    ? { word: meaning(nameBefore), isBare: false }
    : { word: { kind: 'servings' }, isBare: true }
}

/**
 * Splits a yield into its amount and unit, or returns `null` when it has no
 * number, or one that is a size, as in "12 inch pizza". Numbers are read as
 * English; see `numbersInEnglish`.
 */
export function splitYield(value: string): YieldParts | null {
  const text = asciiAmounts(value.normalize('NFC'))
    .replace(OPTIONAL_PLURAL, '')
    .replace(SERVING_SIZE, '')
    .replace(/\s+/g, ' ')
  const match = YIELD_AMOUNT.exec(text)

  if (!match?.groups) {
    return null
  }

  const { lower, amount = '' } = match.groups
  const quantity = parseAmount(lower ?? amount)
  const upper = parseAmount(amount)

  if (!Number.isFinite(quantity) || !Number.isFinite(upper) || upper < quantity) {
    return null
  }

  const before = text.slice(0, match.index)
  const after = text.slice(match.index + match[0].length)

  if (SIZE_AFTER.test(after)) {
    return null
  }

  const isRange = upper > quantity
  const { word, isBare } = findYieldWord(before, after)

  // "4/6 personnes" is a range to some writers, and never two thirds of a serving.
  if (word?.kind === 'servings' && /^(?!1\/)\d+\//.test(amount)) {
    return null
  }

  const kind = word?.kind ?? null
  const countedBy = word?.unit?.[0] === DOZEN ? 12 : 1
  const names = word?.unit ?? genericNames(kind)
  const reading = {
    quantity: quantity * countedBy,
    upperQuantity: isRange ? upper * countedBy : null,
  }

  return {
    ...reading,
    kind,
    // A dozen is read as 12 items.
    unit: names ? nameFor(countedBy === 1 ? names : ITEM_NAMES, reading) : unitText(after),
    amount: isRange ? `${lower}-${amount}` : amount,
    countedBy,
    names,
    keepsRemark: word?.unit !== undefined,
    before,
    after,
    isBare,
  }
}

/** The names for a kind whose word is not a unit of its own, such as "Personen". */
function genericNames(kind: YieldKind | null): YieldUnit | null {
  if (kind === 'servings') return SERVING_NAMES
  return kind === 'items' ? ITEM_NAMES : null
}

/** The singular or plural name for a quantity. */
export function nameFor(
  [singular, plural]: YieldUnit,
  { quantity, upperQuantity }: Pick<YieldReading, 'quantity' | 'upperQuantity'>,
): string {
  return upperQuantity === null && quantity > 0 && quantity <= 1 ? singular : plural
}

/** Removes remarks in parentheses that hold a number, such as "(about 120 crackers)". */
export const removeNumberedRemarks = (text: string): string =>
  text.replace(REMARK, (remark) => (/\d/.test(remark) ? '' : remark))

/**
 * The words after an amount that say what it counts. `null` when they hold
 * another number, which the amount does not cover ("9 large or 16 small
 * brownies", "2 adults and a child"), or are joined to it ("2-layer").
 */
function unitText(after: string): string | null {
  const text = removeNumberedRemarks(after).replace(/\s+/g, ' ').trim()

  return /\d|^-/.test(text) || CHILDREN.test(text) ? null : text || null
}

/**
 * How much a yield says beyond its number. A range says more than a unit, so
 * that "4-6" is used over "4 servings".
 */
function specificity({ upperQuantity, isBare }: YieldParts): number {
  return (upperQuantity === null ? 0 : 2) + (isBare ? 0 : 1)
}

/**
 * Picks the yield to read when a page publishes several. WordPress recipe
 * cards write the number first and the full text second (`["28", "28-32
 * cookies"]`), so a later text replaces the first when it starts from the
 * same quantity and says more.
 */
export function mostSpecificYield(texts: readonly string[]): string | undefined {
  const [first, ...others] = texts
  let best = first
  let bestParts = first === undefined ? null : splitYield(first)

  for (const text of others) {
    const parts = splitYield(text)

    if (
      parts &&
      bestParts &&
      parts.quantity === bestParts.quantity &&
      (bestParts.isBare || parts.kind === bestParts.kind) &&
      (bestParts.upperQuantity === null || parts.upperQuantity === bestParts.upperQuantity) &&
      specificity(parts) > specificity(bestParts)
    ) {
      best = text
      bestParts = parts
    }
  }

  return best
}
