import { describe, expect, it } from 'bun:test'
import { readdirSync } from 'node:fs'
import path from 'node:path'

import { unitsOfMeasure } from 'parse-ingredient'

import { DURATION_WORDS } from '../durations'
import {
  DECLARED_INGREDIENT_UNIT_WORDS,
  INGREDIENT_ABOUT_ENDINGS,
  INGREDIENT_AMOUNT_WORDS,
  INGREDIENT_FILL_WORDS,
  INGREDIENT_HALF_WORDS,
  INGREDIENT_UNIT_WORDS,
  UNDOTTED_INGREDIENT_UNIT_WORDS,
} from '../ingredient-units'
import { INSTRUCTION_HEADING_WORDS, INSTRUCTION_PHRASE_WORDS } from '../instruction-headings'
import { RANGE_WORDS } from '../ranges'
import {
  STEP_COUNTER_WORDS,
  STEP_LABEL_WORDS,
  STEP_ORDINAL_WORDS,
  STEP_REFERENCE_WORDS,
} from '../step-labels'
import type { DurationWords } from '../types'
import { YIELD_WORDS } from '../yields'

const LANGUAGES_DIR = path.resolve(import.meta.dir, '..')

/** Each word group a Language Vocabulary can export, and the list that combines it. */
const COMBINED = {
  declaredIngredientUnitWords: Object.values(DECLARED_INGREDIENT_UNIT_WORDS),
  durationWords: DURATION_WORDS,
  ingredientAboutEndings: INGREDIENT_ABOUT_ENDINGS,
  ingredientAmountWords: INGREDIENT_AMOUNT_WORDS,
  ingredientFillWords: INGREDIENT_FILL_WORDS,
  ingredientHalfWords: Object.values(INGREDIENT_HALF_WORDS),
  ingredientUnitWords: INGREDIENT_UNIT_WORDS,
  instructionHeadingWords: INSTRUCTION_HEADING_WORDS,
  instructionPhraseWords: INSTRUCTION_PHRASE_WORDS,
  rangeWords: RANGE_WORDS,
  stepCounterWords: STEP_COUNTER_WORDS,
  stepLabelWords: STEP_LABEL_WORDS,
  stepOrdinalWords: STEP_ORDINAL_WORDS,
  stepReferenceWords: STEP_REFERENCE_WORDS,
  undottedIngredientUnitWords: Object.values(UNDOTTED_INGREDIENT_UNIT_WORDS),
  yieldWords: YIELD_WORDS,
}

const vocabularies = await Promise.all(
  readdirSync(LANGUAGES_DIR)
    .filter((file) => /^[a-z]{2,3}\.ts$/.test(file))
    .map(async (file) => ({
      language: path.basename(file, '.ts'),
      groups: (await import(path.join(LANGUAGES_DIR, file))) as Record<string, unknown>,
    })),
)

/** Every string in a word group, however it is nested. */
function wordsIn(group: unknown): string[] {
  if (typeof group === 'string') return [group]
  return Object.values(group as object).flatMap(wordsIn)
}

describe('Language Vocabularies', () => {
  it('finds the vocabulary files', () => {
    expect(vocabularies.map(({ language }) => language)).toContain('en')
  })

  it.each(vocabularies)('combines every word group of $language', ({ groups }) => {
    expect(Object.keys(groups).length).toBeGreaterThan(0)

    for (const [name, group] of Object.entries(groups)) {
      expect(Object.keys(COMBINED)).toContain(name)
      expect(COMBINED[name as keyof typeof COMBINED] as readonly unknown[]).toContain(group)
    }
  })

  // Matching lowercases text or ignores case, and words go into patterns unescaped.
  it.each(vocabularies)('writes $language words in lowercase letters', ({ groups }) => {
    for (const word of wordsIn(groups)) {
      expect(word).toMatch(/^[\p{L}\p{M}]+(?: [\p{L}\p{M}]+)*$/u)
      expect(word).toBe(word.toLowerCase())
    }
  })

  it('gives each duration word one meaning across languages', () => {
    type Unit = Exclude<keyof DurationWords, 'numerals'>
    const units = new Map<string, Unit>()

    // Numerals stand before a unit: "일" is a day after a number and "one" before a minute.
    for (const { numerals: _, ...words } of DURATION_WORDS) {
      for (const unit of Object.keys(words) as Unit[]) {
        for (const word of words[unit] ?? []) {
          expect([word, units.get(word) ?? unit]).toEqual([word, unit])
          units.set(word, unit)
        }
      }
    }
  })

  it('gives each yield word one meaning across languages', () => {
    const kinds = new Map<string, string>()

    for (const words of YIELD_WORDS) {
      for (const [kind, group] of Object.entries(words)) {
        for (const word of wordsIn(group)) {
          expect([word, kinds.get(word) ?? kind]).toEqual([word, kind])
          kinds.set(word, kind)
        }
      }
    }
  })

  it('limits declared words to their own language', () => {
    for (const { language, groups } of vocabularies) {
      expect(groups.declaredIngredientUnitWords).toBe(DECLARED_INGREDIENT_UNIT_WORDS[language])
      expect(groups.ingredientHalfWords).toBe(INGREDIENT_HALF_WORDS[language])
      expect(groups.undottedIngredientUnitWords).toBe(UNDOTTED_INGREDIENT_UNIT_WORDS[language])
    }
  })

  // A declared word may override another language's: "cc" is a teaspoon in French.
  it('gives each ingredient unit word one meaning, and none that the parser already gives', () => {
    const units = new Map<string, string>()

    for (const [id, { short, plural, alternates = [] }] of Object.entries(unitsOfMeasure)) {
      for (const word of [id, short, plural, ...alternates]) units.set(word.toLowerCase(), id)
    }

    for (const [id, words] of INGREDIENT_UNIT_WORDS.flatMap(Object.entries<readonly string[]>)) {
      // `prepareIngredient` defines the two units that the parser doesn't have.
      expect([...Object.keys(unitsOfMeasure), 'centiliter', 'decagram']).toContain(id)

      for (const word of words) {
        expect([word, units.get(word) ?? id]).toEqual([word, id])
        units.set(word, id)
      }
    }
  })

  // Our own list, because parse-ingredient is an optional dependency.
  it('knows the volume and weight units that parse-ingredient does', () => {
    const notYields = new Set(['dash', 'drop', 'milligram', 'pinch'])
    const measures = new Map(YIELD_WORDS.flatMap(({ measureUnits = [] }) => measureUnits))
    const units = Object.entries(unitsOfMeasure).filter(
      ([name, { type }]) => (type === 'volume' || type === 'mass') && !notYields.has(name),
    )

    expect(units.length).toBeGreaterThan(0)

    for (const [name, { plural }] of units) {
      expect([name, measures.get(name)]).toEqual([name, plural])
    }
  })
})
