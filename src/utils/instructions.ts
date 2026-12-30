import type { CheerioAPI } from 'cheerio'

import { ExtractionFailedException } from '@/exceptions'
import {
  INSTRUCTION_HEADING_WORDS,
  INSTRUCTION_PHRASE_WORDS,
} from '@/languages/instruction-headings'
import {
  STEP_LABEL_SEPARATOR,
  STEP_LABEL_WORD,
  UNSPACED_STEP_LABEL,
} from '@/languages/step-label-pattern'
import { wordPattern } from '@/languages/word-pattern'
import { anyEncoding, COLONS, DIGIT } from '@/languages/writing-systems'
import type { InstructionGroup, InstructionItem, Instructions } from '@/types/recipe.interface'

import { type TextGroup, textGroups, type TextGroupStructure } from './dom'
import { isPlainObject, isString } from './index'
import { normalizeString, splitToList } from './parsing'

/**
 * The Recipe Page markup a Scraper reads steps from: each `item` is a step,
 * and each optional `heading` names the Instruction Group of the steps after
 * it.
 */
export interface InstructionStructure extends TextGroupStructure {
  /**
   * Read the page only when the Structured Data has no steps. By default the
   * page's steps win, and the Structured Data is the fallback.
   */
  fallbackOnly?: boolean
}

/**
 * A heading at the start of the instructions text, such as "Directions:". A
 * word such as "步骤" is part of a Step Label when a number follows it.
 */
const INSTRUCTION_HEADING_PATTERN = new RegExp(
  `^\\s*(?!${UNSPACED_STEP_LABEL})${wordPattern(INSTRUCTION_HEADING_WORDS.flat())}(?![\\p{L}\\p{N}])\\s*[${COLONS}]?\\s*`,
  'iu',
)

/** A heading that can also start a sentence, so a colon or a line break must follow: "Cách làm:". */
const INSTRUCTION_PHRASE_PATTERN = new RegExp(
  `^\\s*${wordPattern(INSTRUCTION_PHRASE_WORDS.flat().map(anyEncoding))}[^\\S\\r\\n]*(?:[${COLONS}]|[\\r\\n])\\s*`,
  'iu',
)

/**
 * Creates an InstructionItem.
 */
export function createInstructionItem(value: string): InstructionItem {
  return { value }
}

/**
 * Creates an InstructionGroup.
 */
export function createInstructionGroup(
  name: string | null,
  items: InstructionItem[] = [],
): InstructionGroup {
  return { name, items }
}

/**
 * Type guard to check if value is an InstructionItem.
 */
export function isInstructionItem(value: unknown): value is InstructionItem {
  return isPlainObject(value) && 'value' in value && isString(value.value)
}

/**
 * Type guard to check if value is an InstructionGroup.
 */
export function isInstructionGroup(value: unknown): value is InstructionGroup {
  return (
    isPlainObject(value) &&
    'name' in value &&
    'items' in value &&
    Array.isArray(value.items) &&
    value.items.every(isInstructionItem)
  )
}

/**
 * Type guard to check if value is an Instructions array.
 */
export function isInstructions(value: unknown): value is Instructions {
  return Array.isArray(value) && value.every(isInstructionGroup)
}

/**
 * Extracts the flat list of instruction values from an Instructions array.
 * Useful when scrapers need to re-group instructions.
 */
export function flattenInstructions(instructions: Instructions): string[] {
  return instructions.flatMap((group) => group.items.map((item) => item.value))
}

/**
 * Converts an array of strings to an Instructions array with a single
 * default group.
 */
export function stringsToInstructions(
  values: string[],
  groupName: string | null = null,
): Instructions {
  const items = values.map(createInstructionItem)
  return [createInstructionGroup(groupName, items)]
}

/**
 * Reads instructions from the Recipe Page markup a Scraper trusts, or keeps
 * the previously extracted Structured Data steps, as `structure` directs.
 *
 * @throws {ExtractionFailedException} When neither source has any steps
 */
export function readPageInstructions(
  $: CheerioAPI,
  instructions: Instructions | undefined,
  structure: InstructionStructure,
): Instructions {
  const hasSteps = instructions?.some((group) => group.items.length > 0) ?? false

  if (structure.fallbackOnly && hasSteps && instructions) {
    return instructions
  }

  const groups = textGroups($, structure)

  if (groups.length === 0 && hasSteps && instructions) {
    return instructions
  }

  return groupsToInstructions(groups)
}

/**
 * Creates Instructions from the groups of text on a Recipe Page. Fails when no
 * group has a step, so that the Structured Data's value is kept.
 */
export function groupsToInstructions(groups: readonly TextGroup[]): Instructions {
  const filled = groups.filter(({ items }) => items.length > 0)

  if (filled.length === 0) throw new ExtractionFailedException('instructions')

  return filled.map(({ name, items }) =>
    createInstructionGroup(name, items.map(createInstructionItem)),
  )
}

/**
 * Removes any heading from the start of the instructions string.
 */
export function removeInstructionHeading(value: string) {
  return value.replace(INSTRUCTION_HEADING_PATTERN, '').replace(INSTRUCTION_PHRASE_PATTERN, '')
}

const NEW_LINE_REGEX = /\n\s*\n+/
const SENTENCE_BOUNDARY_REGEX = /(?<=\.)\s+(?=[A-Z])/

/**
 * Splits a recipe instructions string into an array of steps.
 * Removes known headings and trims whitespace.
 */
export function splitInstructions(value: string) {
  if (!value) return []

  const cleaned = removeInstructionHeading(value).trim()

  // Split on double newlines or paragraph breaks
  let steps = splitToList(cleaned, NEW_LINE_REGEX)

  // If only one step, try splitting on sentence boundaries as fallback
  if (steps.length === 1) {
    steps = splitToList(cleaned, SENTENCE_BOUNDARY_REGEX)
  }

  return steps
}

const NUMBERED_STEP_REGEX = /(?:^|\s)(\d+)\.\s+/g

/**
 * Splits text containing inline numbered steps such as
 * "1. Heat oil. 2. Add onions." into individual instruction strings.
 */
export function splitNumberedInstructions(value: string): string[] {
  const normalized = normalizeString(value)
  const matches = Array.from(normalized.matchAll(NUMBERED_STEP_REGEX))

  if (matches.length === 0) {
    return normalized ? [normalized] : []
  }

  const steps: string[] = []
  const firstMatch = matches[0]

  if (firstMatch && firstMatch.index > 0) {
    const prefix = normalizeString(normalized.slice(0, firstMatch.index))
    if (prefix) {
      steps.push(prefix)
    }
  }

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i]
    const nextMatch = matches[i + 1]

    if (!match) {
      continue
    }

    const start = match.index + match[0].length
    const end = nextMatch ? nextMatch.index : normalized.length
    const step = normalizeString(normalized.slice(start, end))

    if (step) {
      steps.push(step)
    }
  }

  return steps
}

/**
 * Step labels, optionally localized, followed by a number: "Step 1",
 * "Schritt 2", "Passo 3", "Étape 4", "stap 5", "第6步", or a bare "1." / "2)".
 */
const STEP_LABEL_PATTERN = new RegExp(
  `^(?:${UNSPACED_STEP_LABEL}|(?:${STEP_LABEL_WORD}\\s*)?${DIGIT}+)(?:\\s*${STEP_LABEL_SEPARATOR})?\\s*`,
  'iu',
)

const TRAILING_STOP = new RegExp(`[.\\u3002${COLONS}]$`, 'u')

// No leading `\s*`: an unanchored whitespace run before `$` backtracks
// quadratically. Whitespace before the ellipsis is trimmed separately.
const TRAILING_ELLIPSIS_PATTERN = /(?:…|\.{3})$/

/**
 * Returns true when a HowToStep `name` adds nothing to its `text` and should
 * not become a step of its own: a numbered label ("Step 1", "1."), a label
 * followed by the start of the text ("Step 1: Preheat oven to…"), a
 * truncated preview of the text, or the start of the text in another case.
 * Real step titles such as "Prepare the dough" are kept.
 *
 * @param name - The HowToStep `name`
 * @param text - The HowToStep `text`
 * @returns Whether the name should be dropped
 */
export function isRedundantStepName(name: string, text: string): boolean {
  const toPreview = (value: string) =>
    value.replace(TRAILING_ELLIPSIS_PATTERN, '').trimEnd().replace(TRAILING_STOP, '').toLowerCase()

  const fullName = normalizeString(name)
  const unlabeledName = fullName.replace(STEP_LABEL_PATTERN, '')

  if (!toPreview(unlabeledName)) {
    return true
  }

  const fullText = normalizeString(text).toLowerCase()
  const texts = [fullText, fullText.replace(STEP_LABEL_PATTERN, '')]
  const previews = [toPreview(fullName), toPreview(unlabeledName)]

  return texts.some((value) => previews.some((preview) => value.startsWith(preview)))
}
