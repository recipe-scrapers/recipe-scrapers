import type { YieldUnit } from '@/languages/types'
import { wordPattern } from '@/languages/word-pattern'
import { YIELD_WORDS } from '@/languages/yields'

import { AMOUNT_RANGE, asciiFractions, parseAmount } from './amounts'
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
  unit?: YieldUnit
  /** The text before and after the amount. */
  before: string
  after: string
  /** Whether the text is a number and nothing about what it counts. */
  isBare: boolean
}

const words = (
  group: 'servings' | 'serves' | 'makes' | 'leadIns' | 'items' | 'lengths' | 'sizes',
) => YIELD_WORDS.flatMap((language) => language[group] ?? [])

const units = (group: 'itemUnits' | 'measureUnits', kind: YieldKind) =>
  YIELD_WORDS.flatMap((language) => language[group] ?? []).flatMap((unit) =>
    unit.map((name) => [name, { kind, unit }] as const),
  )

const YIELD_WORD_MEANINGS: ReadonlyMap<string, YieldWord> = new Map<string, YieldWord>([
  ...units('itemUnits', 'items'),
  ...units('measureUnits', 'measure'),
  ...[...words('servings'), ...words('serves')].map(
    (name) => [name, { kind: 'servings' }] as const,
  ),
  ...[...words('items'), ...words('makes')].map((name) => [name, { kind: 'items' }] as const),
])

const YIELD_WORD = `(?<word>${wordPattern(YIELD_WORD_MEANINGS.keys())})(?![\\p{L}\\p{N}])`

// Unanchored, so it starts at the first digit in the text.
const YIELD_AMOUNT = new RegExp(AMOUNT_RANGE, 'iu')

/** The word right after the amount, allowing sizes: "large cookies". */
const WORD_AFTER = new RegExp(
  `^[\\s.:-]*(?:${wordPattern(words('sizes'))}\\s+)*${YIELD_WORD}`,
  'iu',
)

/** Any recognized word before the amount, as in "Cookies: 24". */
const WORDS_BEFORE = new RegExp(`(?<![\\p{L}\\p{N}])${YIELD_WORD}`, 'giu')

const SERVES_BEFORE = new RegExp(`(?<!\\p{L})${wordPattern(words('serves'))}[\\s:]*$`, 'iu')

/** A unit of length after the amount, as in "12-inch pizza" or `9" pie`. */
const LENGTH_AFTER = new RegExp(
  `^[\\s-]*(?:${wordPattern(words('lengths'))}(?!\\p{L})|["\\u201d\\u2033])`,
  'iu',
)

/** Words that only introduce the number: the "Makes about" of "Makes about 6 burritos". */
const LEAD_IN = new RegExp(
  `^(?:${wordPattern([...words('makes'), ...words('leadIns')])}(?!\\p{L})[\\s.:~]*)+(?=[\\d\u00bc-\u00be\u2150-\u215e])`,
  'iu',
)

/** Removes words that only introduce the number, so "Makes 6 burritos" is "6 burritos". */
export function removeLeadIn(text: string): string {
  return text.replace(LEAD_IN, '')
}

/** A remark between the amount and its unit, as in "2 (9-inch) cakes". */
const LEADING_PARENTHETICAL = /^\s*\([^()]*\)/

/** The "(s)" of "4 serving(s)". */
export const OPTIONAL_PLURAL = /(?<=\p{L})\((?:s|es)\)/giu

const DOZEN = 'dozen'

/**
 * Decides what the amount counts from the text on either side of it. Only
 * the word right after the amount is its unit: in "750 g cake" it is not
 * "cake". With no word after it, one before it can say ("Cookies: 24").
 */
function findYieldWord(before: string, after: string): { word?: YieldWord; isBare: boolean } {
  const rest = after.replace(LEADING_PARENTHETICAL, ' ')
  const nameAfter = WORD_AFTER.exec(rest)?.groups?.word
  const meaning = (name: string | undefined) => YIELD_WORD_MEANINGS.get(name?.toLowerCase() ?? '')

  if (nameAfter) {
    return { word: meaning(nameAfter), isBare: false }
  }

  // "Serves 4 as a main" counts servings whatever the rest says.
  if (SERVES_BEFORE.test(before)) {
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
 * number, one that could be read in two ways, such as "1,000", or one that is a
 * size, as in "12 inch pizza".
 */
export function splitYield(value: string): YieldParts | null {
  const text = asciiFractions(value).replace(OPTIONAL_PLURAL, '')
  const match = YIELD_AMOUNT.exec(text)

  if (!match?.groups) {
    return null
  }

  const { lower, amount = '' } = match.groups
  const quantity = parseAmount(lower ?? amount)
  const upper = parseAmount(amount)
  const isAmbiguous = [lower, amount].some((part) => part && /[.,]\d{3}/.test(part))

  if (!Number.isFinite(quantity) || !Number.isFinite(upper) || upper < quantity || isAmbiguous) {
    return null
  }

  const before = text.slice(0, match.index)
  const after = text.slice(match.index + match[0].length)

  if (LENGTH_AFTER.test(after)) {
    return null
  }

  const isRange = upper > quantity
  const { word, isBare } = findYieldWord(before, after)

  // "4/6 personnes" is a range to some writers, and never two thirds of a serving.
  if (word?.kind === 'servings' && /^(?!1\/)\d+\//.test(amount)) {
    return null
  }

  const countedBy = word?.unit?.[0] === DOZEN ? 12 : 1

  return {
    amount: isRange ? `${lower}-${amount}` : amount,
    quantity: quantity * countedBy,
    upperQuantity: isRange ? upper * countedBy : null,
    kind: word?.kind ?? null,
    countedBy,
    unit: word?.unit,
    before,
    after,
    isBare,
  }
}

/** How much a yield says beyond its number: a range, and what it counts. */
function specificity({ upperQuantity, isBare }: YieldParts): number {
  return (upperQuantity === null ? 0 : 1) + (isBare ? 0 : 1)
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
