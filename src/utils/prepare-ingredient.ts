import {
  DECLARED_INGREDIENT_UNIT_WORDS,
  INGREDIENT_ABOUT_ENDINGS,
  INGREDIENT_AMOUNT_WORDS,
  INGREDIENT_FILL_WORDS,
  INGREDIENT_HALF_WORDS,
  INGREDIENT_UNIT_WORDS,
  UNDOTTED_INGREDIENT_UNIT_WORDS,
} from '@/languages/ingredient-units'
import { RANGE_WORDS } from '@/languages/ranges'
import type { IngredientAmountWords } from '@/languages/types'
import { wordPattern } from '@/languages/word-pattern'
import {
  asciiDigits,
  asciiLetters,
  COLONS,
  HAN_NUMBER_PART,
  HAN_NUMERAL,
  hasHangul,
  hasUnspacedLetter,
  isHangul,
  isUnspaced,
  PARENTHETICAL,
  parseHanNumeral,
} from '@/languages/writing-systems'
import { YIELD_WORDS } from '@/languages/yields'
import type {
  IngredientParserOptions,
  IngredientParserUnitOfMeasure,
} from '@/types/ingredient-parser.interface'

import { asciiAmounts, HYPHENS, parseAmount, RANGE_SIGN, VULGAR_FRACTION } from './amounts'
import { numbersInEnglish, parseNumber } from './numbers'

type UnitDefinitions = Readonly<Record<string, IngredientParserUnitOfMeasure>>

/** What `prepareIngredient` needs besides the line. */
export interface PrepareIngredientContext {
  /** The `unitsOfMeasure` export of `parse-ingredient`. */
  unitsOfMeasure: UnitDefinitions
  /**
   * The language the line is written in, such as a Recipe Object's
   * `language`. It settles short units such as "EL" and numbers such as
   * `1.234`. Without one they are read as English.
   */
  language?: string | null
  /** Your own `parse-ingredient` options, which win over the ones chosen here. */
  options?: IngredientParserOptions
}

/** The arguments to call `parseIngredient` with. */
export interface PreparedIngredient {
  /**
   * The line, or the same line with its amount and unit first where the parser
   * could not read it otherwise: "500 克 五花肉" for "五花肉500克".
   */
  text: string
  options: IngredientParserOptions
}

/** The unit words for one language and one set of caller units. */
interface UnitVocabulary {
  /** Definitions to pass as `additionalUOMs`. */
  definitions: Record<string, IngredientParserUnitOfMeasure>
  /** An amount and a unit of several words, as in "2 c. à soupe". */
  phrase: RegExp
  /**
   * A whole number and its fraction: "1 e 1/2", "1 et demie", "1 càc et demie", "1 lít rưỡi".
   * It can be the upper end of a range, as in "1 to 1 and 1/2".
   */
  mixed: RegExp
  /** A hyphen in one amount: the first of "2-1/2 cups", and both of "2- to 3-pound". */
  hyphens: RegExp
  /** What must follow such an amount for the parser to measure it in a description. */
  measured: RegExp
  /**
   * An amount at the start of a line that a hyphen joins to its unit, as in
   * "3-pound" and "2 to 3-pound", and the unit to a word: "400-g-Dose".
   */
  joinedUnit: RegExp
  /** A count and a size, or one amount: "4 1/4-pound burgers", "1 1/2-pound steak". */
  countOrMixed: RegExp
  /** An amount with a word for how full its unit is: "1 scant cup", "scant 1/2 cup". */
  filled: RegExp
  /** An amount, or an amount and its unit, that "ish" makes approximate. */
  approximate: RegExp
  /** What follows a half that belongs to the unit before it: "de cannelle", or nothing. */
  afterUnitHalf: RegExp
  /** A half on its own, as in "meia xícara". Only for a language that has them. */
  half?: RegExp
  /** A range with a word between its ends, as in "2 à 3". */
  wordRange: RegExp
  /** What can follow an amount at the end of a line: a unit, or nothing. */
  lastUnit: RegExp
  /** The same, also after the upper end of a range: "to 3 cups". */
  lastEnd: RegExp
  /** An amount in digits with its unit, in Chinese, Japanese or Korean. */
  digits: RegExp
  /** An amount in Chinese numerals with its unit. */
  numerals: RegExp
  /** An amount in Korean words with its unit, as in "두 개". */
  numberWords: RegExp
  /** The upper end of a range that repeats its unit, as in "大さじ1〜大さじ2". */
  upperEnd: RegExp
}

/**
 * The units of ours that `parse-ingredient` doesn't have. Their symbols are not in
 * `short`, which is read on every page: "2 cl garlic" is two cloves in English.
 */
const OWN_UNITS: UnitDefinitions = {
  centiliter: { short: 'centiliter', plural: 'centiliters', type: 'volume', conversionFactor: 10 },
  decagram: { short: 'decagram', plural: 'decagrams', type: 'mass', conversionFactor: 10 },
}

/**
 * Range words that are English too. The parser reads "to" and "or", but "1/2 of
 * 1 lemon" is a range ("or") only in Dutch.
 */
const ENGLISH_RANGE_WORDS = ['to', 'or', 'of']

const amountWords = (group: keyof IngredientAmountWords) =>
  INGREDIENT_AMOUNT_WORDS.flatMap((language) => language[group] ?? [])

const yieldWords = (
  group: 'approximations' | 'leadIns',
  isScript: (word: string) => boolean = isUnspaced,
) => YIELD_WORDS.flatMap((language) => language[group] ?? []).filter(isScript)

/** The "about" that Korean attaches to a unit, as in "3개정도". */
const hangulAbout = () => wordPattern(yieldWords('approximations', isHangul))

/** Where a Korean unit ends. Unlike a Chinese one, it can be the start of a longer word: "3개월". */
const hangulEnd = () => `${hangulAbout()}?(?![\\p{L}\\p{N}])`

/** The half of "1컵 반". */
const hangulHalf = () => `\\s?${wordPattern(amountWords('halves').filter(isHangul))}`

/** Metric units, which are written the same in scripts without spaces. */
const METRIC = '(?:kg|mg|ml|cl|dl|cc|cm|mm|g|l)(?![a-z])'

/** The metric units that say how big a piece is, unless there is no other amount. */
const LENGTH = /^[cm]m$/i

/** Pattern source for text with no amount in it. */
const NO_NUMBER = '[^\\d\\u00bc-\\u00be\\u2150-\\u215e]*'

const LETTER = /^[\p{L}\p{N}]/u

/** What makes an amount only part of the total, as in "大さじ2+大さじ3" or "200g×2". */
const CALCULATION = /^\s*[+\uff0b\u00d7\u2715*x]/iu

/** Signs that lead to an amount at the end of a line, as in "Sel - 1 c. à café". */
const BEFORE_LAST_AMOUNT = /[\s:,\u2013-]+$/

function buildPatterns() {
  // A plus sign also joins a whole number to its fraction, and in Japanese a middle dot.
  const joiner = `(?:${wordPattern(amountWords('fractionJoiners'))}|\\u30fb|\\+)`
  const part = String.raw`(?:\d+[/\u2044]\d+|${VULGAR_FRACTION})`
  // One amount: `2`, `1.5`, `1/2`, `½`, `1 1/2`, `1½` or `1と1/2`.
  const number = String.raw`(?:${part}|\d+(?:[.,]\d+)*(?:(?:\s*${joiner}\s*|\s+|-)${part}|\s*${VULGAR_FRACTION})?)`
  const range = String.raw`\s*(?:${RANGE_SIGN}|${wordPattern(RANGE_WORDS.flat())}(?!\p{L}))\s*`
  const notMixed = String.raw`(?!\d+-\d+[/\u2044])`

  return {
    /** Pattern source for an amount or a range of two. */
    amount: `(?:${notMixed}${number}${range}${number}|${number})`,
    /**
     * What can come before the last number of the line's own amount: nothing,
     * the start of a range, "scant", or an "of" as in "Juice of 2 lemons".
     */
    amountStart: new RegExp(
      `^(?:\\s*(?:${wordPattern(INGREDIENT_FILL_WORDS.flat())}\\s+)?|${NO_NUMBER}(?<!\\p{L})(?:of|from)\\s+)(?:${number}${range})?$`,
      'iu',
    ),
    /** The two ends of a range. */
    ends: new RegExp(`^${notMixed}(${number})${range}(${number})$`, 'iu'),
    joiner: new RegExp(joiner, 'u'),
    number,
    /** Pattern source for a fraction. */
    part,
    range,
    remarks: new RegExp(PARENTHETICAL, 'gu'),
    /** Words that introduce an amount, and signs that lead to it. */
    before: new RegExp(
      `(?:\\s|[${COLONS},\\uff0c\\u3001\\u2026\\u30fb]|${wordPattern(yieldWords('leadIns'))}|(?<!\\p{L})${wordPattern(yieldWords('leadIns', isHangul))})+$`,
      'u',
    ),
    /** What follows an amount that only describes the food: "6枚切り", "5cm角". */
    descriptor: new RegExp(`^\\s*${wordPattern(amountWords('descriptors'))}`, 'u'),
    /** What comes before a numeral that is not, or not all of, the amount. */
    beforeOtherNumeral: new RegExp(
      `(?:${HAN_NUMBER_PART}|${wordPattern(amountWords('numeralPrefixes'))}|(?:${HAN_NUMERAL}|\\d)\\s*(?:[\\u3001,\\uff0c]|${RANGE_SIGN}))\\s*$`,
      'u',
    ),
    /** A second amount that the first leads to: "两个或三个", "1个、2个". */
    otherEnd: new RegExp(
      `^\\s*(?:\\u3001|${RANGE_SIGN}|${wordPattern(RANGE_WORDS.flat().filter(isUnspaced))})\\s*(?:${HAN_NUMERAL}|\\d)`,
      'u',
    ),
    /** The same after an amount in Korean words: "한 개 또는 두 개". */
    otherWordEnd: new RegExp(
      `^\\s*(?:${RANGE_SIGN}|${wordPattern(RANGE_WORDS.flat().filter(isHangul))})\\s*(?:\\d|${wordPattern(amountWords('numberWords'))})`,
      'u',
    ),
    /** A number in the text before an amount, and not in a name such as "T45". */
    otherNumber: new RegExp(`(?<![\\p{L}\\d])(?:\\d|${VULGAR_FRACTION})`, 'u'),
    /** An "about" after an amount, as in "500g前後". */
    after: new RegExp(
      `^(?:${wordPattern(yieldWords('approximations'))}|\\s?${hangulAbout()})(?![\\p{L}\\p{N}])`,
      'u',
    ),
  }
}

let builtPatterns: ReturnType<typeof buildPatterns> | undefined

/**
 * The patterns that don't depend on the units. Built on first use, so that a
 * bundler can leave all of this out of an app that doesn't prepare ingredients.
 */
const patterns = () => (builtPatterns ??= buildPatterns())

/**
 * Removes what a pattern matches at the end of a text. It looks at the last few
 * characters only, so that a long run of them elsewhere can't slow it down.
 */
const trimEnd = (text: string, pattern: RegExp): string =>
  text.slice(0, -40) + text.slice(-40).replace(pattern, '')

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

/**
 * The ways a unit is written: with an optional plural ("Prise(n)"), an
 * abbreviation with its dot ("Pck."), and a phrase with its dots ("c. à s.", "c.à.s")
 * or with parentheses ("colher (sopa)"). `names` are all the names of the unit, and
 * `undotted` the words that mean something else with a dot.
 */
function spellings(unit: string, names: readonly string[], undotted: readonly string[]): string[] {
  if (isUnspaced(unit) || isHangul(unit)) return [unit]

  const [first = '', ...others] = unit.split(' ')
  const last = others.at(-1)
  const optionalPlurals = ['s', 'es', 'e', 'n', 'en']
    .filter((ending) => names.includes([first + ending, ...others].join(' ')))
    .map((ending) => [`${first}(${ending})`, ...others].join(' '))

  if (!last) {
    const hasDot = unit.length <= 5 && !undotted.includes(unit)
    return [unit, ...(hasDot ? [`${unit}.`] : []), ...optionalPlurals]
  }

  const phrases = [unit, ...optionalPlurals]
  if (others[0] === 'de') phrases.push(`${first} (${last})`, `${first} (de ${last})`)
  if (last.length === 1) {
    const joined = unit.replaceAll(' ', '.')
    phrases.push(`${unit}.`, joined, `${joined}.`)
  }

  return first.length <= 5
    ? phrases.flatMap((phrase) => [phrase, phrase.replace(first, `${first}.`)])
    : phrases
}

const namesOf = ({ short, plural, alternates = [] }: IngredientParserUnitOfMeasure) => [
  short,
  plural,
  ...alternates,
]

/**
 * Adds our unit words to the caller's units, or to the parser's own. A word
 * the caller gives a meaning keeps it, and the caller's units come last
 * because the parser uses the last meaning it is given.
 */
function buildVocabulary(
  unitsOfMeasure: UnitDefinitions,
  callerUnits: UnitDefinitions,
  language: string,
): UnitVocabulary {
  const callerNames = new Set(
    Object.entries(callerUnits)
      .flatMap(([id, unit]) => [id, ...namesOf(unit)])
      .map((name) => name?.toLowerCase()),
  )
  const declared = Object.hasOwn(DECLARED_INGREDIENT_UNIT_WORDS, language)
    ? DECLARED_INGREDIENT_UNIT_WORDS[language]
    : undefined
  const undotted = UNDOTTED_INGREDIENT_UNIT_WORDS[language] ?? []
  const meanings = new Map<string, string>()

  // The declared language comes last: "cc" is a teaspoon in French.
  for (const words of [...INGREDIENT_UNIT_WORDS, declared ?? {}]) {
    for (const [id, names] of Object.entries(words)) {
      for (const name of names.flatMap((unit) => spellings(unit, names, undotted))) {
        if (!callerNames.has(name)) meanings.set(name, id)
      }
    }
  }

  const extend = (id: string, unit: IngredientParserUnitOfMeasure) => ({
    ...unit,
    alternates: [
      ...(unit.alternates ?? []),
      ...[...meanings].flatMap(([name, meaning]) => (meaning === id ? name : [])),
    ],
  })
  const definitions: UnitVocabulary['definitions'] = {}

  for (const id of new Set(meanings.values())) {
    const unit = unitsOfMeasure[id] ?? OWN_UNITS[id]
    if (unit && !Object.hasOwn(callerUnits, id)) definitions[id] = extend(id, unit)
  }

  for (const [id, unit] of Object.entries(callerUnits)) definitions[id] = extend(id, unit)

  const names = Object.values(definitions).flatMap(namesOf).filter(Boolean)
  const phrases = names.filter((name) => name.includes(' ') && !isUnspaced(name))
  const units = names.filter(isUnspaced)
  const counters = amountWords('counters')
  const counted = wordPattern([...units, ...counters.filter(isUnspaced)].map(escaped))
  const hangulUnits = [...names, ...counters].filter(isHangul).map(escaped)
  const hangulUnit = `${wordPattern(hangulUnits)}(?=(?:${hangulHalf()})?${hangulEnd()})`
  const unitAfter = `(?:${counted}|${wordPattern(amountWords('sizes'))}${counted}|${hangulUnit})`
  const half = `(?<half>${wordPattern(amountWords('halves').filter(isUnspaced))}|${hangulHalf()}(?=${hangulEnd()}))?`
  const { amount, number, part, range } = patterns()
  const unitBefore = wordPattern(amountWords('unitsBefore'))
  // The parser also reads a unit's ID, which is its singular: "cup".
  const allNames = Object.entries({ ...unitsOfMeasure, ...definitions })
    .flatMap(([id, unit]) => [id, ...namesOf(unit)].map((name) => [name, unit.type] as const))
    .filter(([name]) => name)
  const spacedUnits = (names: string[]) =>
    wordPattern(names.filter((name) => !isUnspaced(name)).map(escaped))
  const spacedUnit = spacedUnits(allNames.map(([name]) => name))
  const sizeUnit = spacedUnits(allNames.flatMap(([name, type]) => (type === 'count' ? [] : name)))
  // In "1 small-ish onion" the ending is about the size, not the amount.
  const amountUnit = spacedUnits(allNames.flatMap(([name, type]) => (type === 'other' ? [] : name)))
  const allHalves = Object.values(INGREDIENT_HALF_WORDS)
  const joiner = wordPattern(allHalves.flatMap(({ joiners }) => joiners))
  const anyHalf = wordPattern(allHalves.flatMap(({ halves }) => halves))
  // It halves the word before it, also one that is no unit we can name: "1 chén rưỡi".
  const halfAfter = wordPattern(allHalves.flatMap(({ halvesAfter = [] }) => halvesAfter))
  const partitive = wordPattern(allHalves.flatMap(({ partitives = [] }) => partitives))
  const fill = wordPattern(INGREDIENT_FILL_WORDS.flat())
  const about = `(?:\\(${HYPHENS}?)?(?<about>${wordPattern(INGREDIENT_ABOUT_ENDINGS.flat())})(?![\\p{L}\\p{N}])\\)?`
  // English is not one of the languages with declared words, so it has none.
  const ownHalves = INGREDIENT_HALF_WORDS[language]
  const notName = ownHalves?.names ? `(?!${wordPattern(ownHalves.names)}(?!\\p{L}))` : ''
  const ranges = RANGE_WORDS.flat().filter(
    (word) => !ENGLISH_RANGE_WORDS.includes(word) || (word === 'of' && language === 'nl'),
  )

  return {
    definitions,
    mixed: new RegExp(
      `^(?<head>${NO_NUMBER})(?<![\\p{L}.,/])(?<from>${number}${range})?(?<whole>\\d+)(?:(?<unit>\\s*${spacedUnit})?(?:\\s+${joiner}\\s+|\\s*&\\s*)(?:(?<part>${part})|${anyHalf}(?![\\p{L}-]))|(?<halved>\\s*${spacedUnit}|\\s+\\p{L}+)?\\s+${halfAfter}(?![\\p{L}-]))`,
      'iu',
    ),
    hyphens: new RegExp(
      `(?<![\\p{L}\\d.,/\\u2044])(?:[1-9]\\d*${HYPHENS}(?=(?<part>${part})(?![\\d/]))|(?:(?<!\\d\\s)${number}|\\d+)${HYPHENS}(?=(?<otherEnd>\\s+${wordPattern(RANGE_WORDS.flat())}\\s+${number})))`,
      'giu',
    ),
    measured: new RegExp(`^(?:${HYPHENS}?${range}${number})?[\\s-]?${spacedUnit}(?!\\p{L})`, 'iu'),
    // "2-in-1" has no inches, and a "6-pack" is one pack.
    joinedUnit: new RegExp(
      `^(?<amount>\\s*(?:${number}${range})?${number})${HYPHENS}(?!in${HYPHENS})(?<unit>${sizeUnit})(?:(?<joined>${HYPHENS})(?=\\p{L})|(?!\\p{L}|${HYPHENS}))`,
      'iu',
    ),
    countOrMixed: new RegExp(`^\\s*\\d+\\s+${part}${HYPHENS}(?=\\p{L})`, 'u'),
    filled: new RegExp(
      `^\\s*(?:(?<amount>${amount})\\s+(?!${spacedUnit}(?!\\p{L}))(?<fill>${fill})|(?<fillBefore>${fill})\\s+(?<amountAfter>${amount}))\\s+(?=(?<unit>${spacedUnit})(?!\\p{L}))`,
      'iu',
    ),
    approximate: new RegExp(
      `^\\s*(?<amount>${amount}(?:\\s*(?:${fill}\\s+)?${amountUnit}(?=[\\s(]|${HYPHENS}))?)\\s*${HYPHENS}?${about}${HYPHENS}?\\s*`,
      'iu',
    ),
    half:
      ownHalves &&
      new RegExp(
        `^\\s*${notName}(?:1\\s+)?${wordPattern(ownHalves.halves)}(?:[\\s-]\\s*(?=${spacedUnit}(?!\\p{L}))|\\s+(?=\\p{L}))`,
        'iu',
      ),
    wordRange: new RegExp(
      `^(?<head>${NO_NUMBER})(?<![\\p{L}.,/])(?<lower>${number})\\s*${wordPattern(ranges)}\\s+(?<upper>${number})(?![\\d/.,])`,
      'iu',
    ),
    afterUnitHalf: new RegExp(`^\\s*(?:$|${partitive}(?!\\p{L}))`, 'iu'),
    lastUnit: new RegExp(`^${spacedUnit}?$`, 'iu'),
    lastEnd: new RegExp(`^(?:${range}${number}\\s*)?${spacedUnit}?$`, 'iu'),
    phrase: new RegExp(
      `(?<![\\p{L}\\d.,/\\u2044])(${amount})\\s*(${wordPattern(phrases.map(escaped))})(?![\\p{L}\\p{N}])`,
      'iu',
    ),
    digits: new RegExp(
      `(?:(?<before>${unitBefore})\\s*|(?<![a-z\\d.,/\\u2044]))(?<amount>${amount})\\s*(?<after>${unitAfter}|${METRIC})?${half}`,
      'giu',
    ),
    numerals: new RegExp(
      `(?<!${HAN_NUMERAL}|\\d)(?<amount>${HAN_NUMERAL}+)(?<after>${unitAfter})${half}`,
      'giu',
    ),
    numberWords: new RegExp(
      `(?<![\\p{L}\\p{N}])(?<amount>${wordPattern([...amountWords('numberWords'), ...amountWords('halves').filter(isHangul)])})\\s?(?<after>${hangulUnit})${half}`,
      'u',
    ),
    upperEnd: new RegExp(
      `^${range}(?:(?<before>${unitBefore})\\s*(?<last>${number})|(?<first>${number})\\s*(?<after>${unitAfter}|${METRIC}))`,
      'iu',
    ),
  }
}

/** Vocabularies by the caller's units, or the parser's own, and then by language. */
const vocabularies = new WeakMap<UnitDefinitions, Map<string, UnitVocabulary>>()

function vocabularyFor(
  unitsOfMeasure: UnitDefinitions,
  callerUnits: UnitDefinitions | undefined,
  language: string | null | undefined,
  line: string,
): UnitVocabulary {
  const key = callerUnits ?? unitsOfMeasure
  const code = language?.split(/[-_]/)[0]?.toLowerCase() ?? ''
  // The script shows the language when the page declares none, or another one.
  const fromHangul = hasHangul(line) ? 'ko' : ''
  const fromScript = hasUnspacedLetter(line) ? 'zh' : fromHangul
  const known = Object.hasOwn(DECLARED_INGREDIENT_UNIT_WORDS, code) ? code : fromScript
  const byLanguage = vocabularies.get(key) ?? new Map<string, UnitVocabulary>()
  const vocabulary =
    byLanguage.get(known) ?? buildVocabulary(unitsOfMeasure, callerUnits ?? {}, known)

  // The parser caches by identity too, so each set of units is built once.
  vocabularies.set(key, byLanguage.set(known, vocabulary))

  return vocabulary
}

/** Writes an amount or a range in ASCII, as in "1 1/2" or "2-3". */
function writeAmount(text: string): string {
  const write = (number: string) =>
    asciiAmounts(number.replace(patterns().joiner, ' '))
      .replace(/-(?=\d+\/)/, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  const [, lower, upper] = patterns().ends.exec(text) ?? []

  return lower && upper ? `${write(lower)}-${write(upper)}` : write(text)
}

interface UnspacedAmount {
  amount: string
  unit: string
  start: number
  end: number
}

/** An amount, `null` when it isn't certain what it is, or `undefined` when there is none. */
type FoundAmount = UnspacedAmount | null | undefined

/** Adds the half of "一个半". It is uncertain in "一个半熟鸡蛋", one soft-boiled egg. */
function withHalf(found: UnspacedAmount, text: string, decimal: string): FoundAmount {
  const value = parseAmount(found.amount)

  return Number.isInteger(value) && !LETTER.test(text.slice(found.end))
    ? { ...found, amount: String(value + 0.5).replace('.', decimal) }
    : null
}

/** Adds the upper end of a range that repeats its unit, as in "200克-250克". */
function withUpperEnd(
  found: UnspacedAmount,
  text: string,
  { upperEnd }: UnitVocabulary,
): FoundAmount {
  const rest = text.slice(found.end)
  const match = upperEnd.exec(rest)
  if (!match) return patterns().otherEnd.test(rest) ? null : found

  const { before, last, first, after } = match.groups ?? {}
  const isSameUnit = (before ?? after)?.toLowerCase() === found.unit.toLowerCase()

  return isSameUnit && !found.amount.includes('-')
    ? {
        ...found,
        amount: `${found.amount}-${writeAmount(last ?? first ?? '')}`,
        end: found.end + match[0].length,
      }
    : null
}

/**
 * Finds the first amount in digits that has a unit. One that only describes the
 * food is skipped ("6枚切り"), and a length is used when it is the only number,
 * because "1cm角 200g" is 200 grams.
 */
function findDigits(
  text: string,
  vocabulary: UnitVocabulary,
  decimal: string,
): { found: FoundAmount; length?: UnspacedAmount } {
  let length: UnspacedAmount | undefined
  let hasOtherNumber = false

  for (const match of text.matchAll(vocabulary.digits)) {
    const { before, amount = '', after, half } = match.groups ?? {}
    const { index: start } = match
    const amountEnd = start + match[0].indexOf(amount, before?.length ?? 0) + amount.length
    const unit = before ?? after

    if (!unit) {
      // A unit the parser may know, as in "2 tbsp 酱油", or the fraction "4分の1".
      if (/^\s*(?:[a-z]|分\s*[之の])/i.test(text.slice(amountEnd, amountEnd + 20))) {
        return { found: null }
      }
      hasOtherNumber = true
      continue
    }

    // After "大さじ2" only a counter for spoonfuls belongs to the amount.
    const isWhole = !before || !after || amountWords('spoonfulCounters').includes(after)
    const end = isWhole ? start + match[0].length : amountEnd
    const found = { amount: writeAmount(amount), unit, start, end }

    if (patterns().descriptor.test(text.slice(end))) {
      hasOtherNumber = true
    } else if (LENGTH.test(unit)) {
      length ??= found
    } else {
      return {
        found:
          half && isWhole ? withHalf(found, text, decimal) : withUpperEnd(found, text, vocabulary),
      }
    }
  }

  return { found: undefined, length: hasOtherNumber ? undefined : length }
}

/**
 * Finds an amount in Chinese numerals. Names contain them too, so one that
 * stands apart is used first ("三只松鼠坚果 一包" is one pack), and otherwise only
 * one that is alone in the line.
 */
function findNumerals(text: string, vocabulary: UnitVocabulary, decimal: string): FoundAmount {
  const attached: UnspacedAmount[] = []

  for (const match of text.matchAll(vocabulary.numerals)) {
    const { amount = '', after: unit = '', half } = match.groups ?? {}
    const { index: start } = match
    const end = start + match[0].length
    const value = parseHanNumeral(amount)
    const rest = text.slice(end)
    const startsApart = !LETTER.test(text.slice(Math.max(0, start - 1), start))
    const endsApart = !LETTER.test(rest.replace(patterns().after, ''))

    if (
      value === null ||
      !(startsApart || endsApart) ||
      // "三枚おろし" is a way to cut fish.
      (!endsApart && /^\p{Script=Hiragana}/u.test(rest)) ||
      patterns().descriptor.test(rest) ||
      patterns().beforeOtherNumeral.test(text.slice(Math.max(0, start - 10), start)) ||
      amountWords('numeralNames').some((name) => text.startsWith(name, start))
    ) {
      continue
    }

    const found = { amount: String(value).replace('.', decimal), unit, start, end }
    if (half) return withHalf(found, text, decimal)
    if (patterns().otherEnd.test(rest)) return null
    if (startsApart && endsApart) return found

    attached.push(found)
  }

  return attached.length === 1 ? attached[0] : undefined
}

/** Finds an amount in Korean words, as in "양파 반 개" (half an onion). */
function findNumberWords(text: string, vocabulary: UnitVocabulary, decimal: string): FoundAmount {
  const match = vocabulary.numberWords.exec(text)
  if (!match) return undefined

  const { amount = '', after: unit = '', half } = match.groups ?? {}
  // A half is not one of the number words, which start at one.
  const value = amountWords('numberWords').indexOf(amount) + 1 || 0.5
  const end = match.index + match[0].length
  const found = {
    amount: String(value).replace('.', decimal),
    unit,
    start: match.index,
    end,
  }
  if (half) return withHalf(found, text, decimal)

  return patterns().otherWordEnd.test(text.slice(end)) ? null : found
}

/**
 * Finds a line's amount and its unit, in digits or else in words.
 * Remarks in parentheses are not looked into.
 */
function findUnspacedAmount(
  line: string,
  vocabulary: UnitVocabulary,
  decimal: string,
): FoundAmount {
  // Each replacement is as long as what it replaces, so positions are the line's.
  const text = asciiLetters(asciiDigits(line)).replace(patterns().remarks, (remark) =>
    '\0'.repeat(remark.length),
  )
  const { found, length } = findDigits(text, vocabulary, decimal)
  if (found !== undefined) return found

  const numeral = findNumerals(text, vocabulary, decimal)
  if (numeral !== undefined) return numeral

  const word = findNumberWords(text, vocabulary, decimal)

  return word === undefined ? length : word
}

/**
 * Writes a Chinese, Japanese or Korean line in the order the parser reads best:
 * amount, unit, then the rest. Other lines, and those without an amount we are
 * sure of, are returned as they are.
 */
function amountFirst(line: string, vocabulary: UnitVocabulary, decimal: string): string {
  if (!hasUnspacedLetter(line) && !hasHangul(line)) return line

  const found = findUnspacedAmount(line, vocabulary, decimal)
  if (!found) return line

  const before = trimEnd(line.slice(0, found.start), patterns().before)
  const after = line.slice(found.end).replace(patterns().after, '')
  if (CALCULATION.test(after)) return line

  const separator = LETTER.test(after) ? ' ' : ''
  const description = `${before}${separator}${after}`.trim()

  return /\p{L}/u.test(description) ? `${found.amount} ${found.unit} ${description}` : line
}

/**
 * Writes an amount that is partly in words as the parser reads it: "1 et demie"
 * as "1 1/2", "meia xícara" as "1/2 xícara" and "2 à 3" as "2-3".
 */
function amountInDigits(
  line: string,
  vocabulary: UnitVocabulary,
  language: string | null | undefined,
): string {
  if (hasUnspacedLetter(line)) return line

  /** Whether the amount is the line's: at its start, or at its end. */
  const isAmount = (head: string, rest: string) =>
    !/\p{L}/u.test(head) || vocabulary.lastUnit.test(rest.trim())
  const valueOf = (amount: string) => parseAmount(numbersInEnglish(amount, language))

  const withMixed = (text: string): string => {
    const mixed = vocabulary.mixed.exec(text)
    if (!mixed) return text

    const { head = '', from = '', whole = '', part = '1/2' } = mixed.groups ?? {}
    const { unit = '', halved = '' } = mixed.groups ?? {}
    const rest = text.slice(mixed[0].length)
    // "1 càc et 1/2 citron" is a teaspoon and half a lemon.
    const isOne = isAmount(head, rest) && (!unit || vocabulary.afterUnitHalf.test(rest))

    return isOne ? `${head}${from}${writeAmount(`${whole} ${part}`)}${unit}${halved}${rest}` : text
  }
  // Once for each end of a range.
  const text = withMixed(withMixed(line))

  const half = vocabulary.half?.exec(text)
  if (half) {
    const rest = text.slice(half[0].length)
    const stated = rest.replace(patterns().remarks, '')

    // A line with another number is about that: "Halve citroenen 2".
    if (!patterns().otherNumber.test(stated)) return `1/2 ${rest}`
  }

  const range = vocabulary.wordRange.exec(text)
  if (range) {
    const { head = '', lower = '', upper = '' } = range.groups ?? {}
    const rest = text.slice(range[0].length)
    const [from, to] = [writeAmount(lower), writeAmount(upper)]

    if (isAmount(head, rest) && valueOf(from) < valueOf(to)) return `${head}${from}-${to}${rest}`
  }

  return text
}

/**
 * Rewrites a hyphen that would make the parser read one amount as two, as in
 * "2-1/2 cups" and "2- to 3-pound", or miss the unit, as in "3-pound", as a
 * space. The line keeps its length, so positions in it stay true. Amounts in
 * the description are left alone unless the parser is asked to measure them.
 */
function withoutHyphens(line: string, vocabulary: UnitVocabulary, isMeasured: boolean): string {
  const pieces: string[] = []
  let end = 0

  for (const match of line.matchAll(vocabulary.hyphens)) {
    const { part, otherEnd } = match.groups ?? {}
    const hyphen = match.index + match[0].length - 1
    // "1-3/2" can only be a range.
    if (part && parseAmount(asciiAmounts(part).trim()) >= 1) continue

    const restStart = hyphen + 1 + (part ?? otherEnd ?? '').length
    const isNearStart = match.index <= 80
    // "2- to 2-1/2" is a range once its first hyphen is a space, but "2-1/2- to 3" is before that.
    const isFirst =
      isNearStart &&
      [line.slice(0, end), [...pieces, ''].join(' ')].some((start) =>
        patterns().amountStart.test(start + line.slice(end, match.index)),
      )
    const isLast =
      line.length - restStart <= 40 && vocabulary.lastEnd.test(line.slice(restStart).trim())
    const isInDescription =
      isMeasured && vocabulary.measured.test(line.slice(restStart, restStart + 40))

    if (isFirst || isLast || isInDescription) {
      pieces.push(line.slice(end, hyphen))
      end = hyphen + 1
    }
  }

  const text = [...pieces, line.slice(end)].join(' ')
  const { amount, unit, joined } = vocabulary.joinedUnit.exec(text)?.groups ?? {}
  if (!amount || !unit || vocabulary.countOrMixed.test(line)) return text

  const start = `${amount} ${unit}${joined ? ' ' : ''}`
  return start + text.slice(start.length)
}

/**
 * Moves a word for how full the unit is to the end, where the parser keeps it
 * in the description: "1 cup flour (scant)" for "1 scant cup flour".
 */
function fillLast(
  line: string,
  { filled }: UnitVocabulary,
  ignoredUnits: readonly string[] = [],
): string {
  const match = filled.exec(line)
  if (!match) return line

  const { amount, amountAfter, fill, fillBefore, unit = '' } = match.groups ?? {}
  if (ignoredUnits.some((ignored) => ignored.toLowerCase() === unit.toLowerCase())) return line

  return `${amount ?? amountAfter} ${line.slice(match[0].length).trimEnd()} (${fill ?? fillBefore})`
}

/**
 * Moves an ending that makes the amount approximate to the end of the line, as
 * `fillLast` does: "1/4 cup honey (ish)" for "1/4-ish cup honey".
 */
function aboutLast(line: string, { approximate }: UnitVocabulary): string {
  const match = approximate.exec(line)
  if (!match) return line

  const { amount = '', about = '' } = match.groups ?? {}

  return `${[amount, line.slice(match[0].length).trimEnd()].filter(Boolean).join(' ')} (${about})`
}

interface PhrasedLine {
  text: string
  /** The unit of several words that the line has, if any. */
  unit?: string
}

/**
 * Finds a unit of several words at the start or the end of a line. At the end,
 * its amount is moved to the start, because the parser only knows how to read
 * one word there, unless the line already has another amount.
 */
function phraseFirst(line: string, { phrase }: UnitVocabulary): PhrasedLine {
  const match = phrase.exec(line)
  const [found = '', amount = '', unit = ''] = match ?? []
  if (!match) return { text: line }

  const before = line.slice(0, match.index)
  const after = line.slice(match.index + found.length)
  const isFirst = before.trim() === ''
  const isLast = after.trim() === ''
  if (isFirst === isLast || (isLast && patterns().otherNumber.test(before))) return { text: line }

  const rest = isFirst ? after : ` ${trimEnd(before, BEFORE_LAST_AMOUNT)}`

  return { text: `${writeAmount(amount)} ${unit}${rest}`, unit }
}

/**
 * The decimal separator that makes the parser read a line's numbers as they
 * should be. The first one with a point or a comma decides.
 */
function decimalSeparatorOf(text: string, language: string | null | undefined): '.' | ',' {
  const [number] = /(?<!\d)\d+(?:[.,]\d+)+/.exec(text) ?? []
  if (!number) return '.'

  const value = parseNumber(numbersInEnglish(number, language))

  return Number.isNaN(value) || Number(number.replaceAll(',', '')) === value ? '.' : ','
}

/**
 * Prepares an ingredient line for `parseIngredient` from `parse-ingredient`,
 * so that it reads units and numbers in the line's language. `parseIngredients`
 * does the same; use this for lines you parse yourself, such as edited ones.
 *
 * Keep the original line to show: the text returned is only for parsing.
 *
 * @param ingredient One ingredient, as the page wrote it
 * @param context The parser's units, the line's language, and your own options
 *
 * @example
 * ```ts
 * import { parseIngredient, unitsOfMeasure } from 'parse-ingredient'
 *
 * const { text, options } = prepareIngredient('2 EL Zucker', { unitsOfMeasure, language: 'de' })
 * parseIngredient(text, options) // 2 tablespoons
 * ```
 */
export function prepareIngredient(
  ingredient: string,
  { unitsOfMeasure, language, options = {} }: PrepareIngredientContext,
): PreparedIngredient {
  // An accent can be a character of its own, which looks the same: "te\u0301p".
  const line = ingredient.normalize('NFC')
  const vocabulary = vocabularyFor(unitsOfMeasure, options.additionalUOMs, language, line)
  // Moving an amount across a line break would give it to another ingredient.
  const isOneLine = !/[\r\n]/.test(line.trim())
  const isMeasured = options.descriptionMeasurements ?? false
  const written = isOneLine
    ? fillLast(
        aboutLast(
          amountInDigits(withoutHyphens(line, vocabulary, isMeasured), vocabulary, language),
          vocabulary,
        ),
        vocabulary,
        options.ignoreUOMs,
      )
    : line
  const prepared: PhrasedLine = isOneLine
    ? phraseFirst(amountFirst(written, vocabulary, options.decimalSeparator ?? '.'), vocabulary)
    : { text: line }
  const isIgnored = options.ignoreUOMs?.some(
    (unit) => unit.toLowerCase() === prepared.unit?.toLowerCase(),
  )
  const { text, unit: phrase } = isIgnored ? { text: written } : prepared

  return {
    text,
    options: {
      ...options,
      decimalSeparator: options.decimalSeparator ?? decimalSeparatorOf(text, language),
      additionalUOMs: vocabulary.definitions,
      // The parser looks for units of up to two words. This makes it look for
      // longer ones, after its first word, which can be a unit itself ("c.").
      ...(phrase &&
        options.partialUnitMatching !== false && {
          partialUnitMatching: true,
          ignoreUOMs: [...(options.ignoreUOMs ?? []), phrase.split(' ')[0] ?? ''],
        }),
    },
  }
}
