import {
  STEP_COUNTER_WORDS,
  STEP_LABEL_WORDS,
  STEP_ORDINAL_WORDS,
  STEP_REFERENCE_WORDS,
} from './step-labels'
import { wordPattern } from './word-pattern'
import { anyEncoding, COLONS, DIGIT, HAN_NUMERAL, isUnspaced } from './writing-systems'

const words = STEP_LABEL_WORDS.flat()
const number = `(?:${DIGIT}+|${HAN_NUMERAL}+)`

// Not a line break: "步骤" on its own line is a heading.
const space = String.raw`[^\S\r\n]*`

/** Pattern source for the word of a label such as "Step 3". The caller adds the number. */
export const STEP_LABEL_WORD = wordPattern(
  words.filter((word) => !isUnspaced(word)).map(anyEncoding),
)

/** A label whose number comes last: "步骤3". */
const NUMBER_LAST = `${wordPattern(words.filter(isUnspaced))}${space}${number}`

/** The words around a label's number. Korean has none before it. */
const ordinals = [
  ...STEP_ORDINAL_WORDS.flat(),
  ...STEP_COUNTER_WORDS.flat().map((after) => ['', anyEncoding(after)] as const),
]

/** A label with a word after its number, and usually before it too: "第三步", "3단계", "3. lépés". */
const NUMBER_INSIDE = `(?:${ordinals
  .map(([before, after]) => `${before && before + space}${number}\\.?${space}${after}`)
  .join('|')})`

/** Pattern source for a label that needs a sign or a space after it: "步骤3", "第三步" or "3단계". */
export const UNSPACED_STEP_LABEL = `(?:${NUMBER_LAST}|${NUMBER_INSIDE})`

/** Signs that can also continue the number, as in "步骤2-3" or "步骤1、2". */
const LIST_SIGNS = String.raw`.\u2013\-\uff0e\uff0d\u3001\u3002\uff0c`

const END_SIGNS = String.raw`)\uff09${COLONS}`

/** Pattern source for what can divide a label from the step's text. */
export const STEP_LABEL_SEPARATOR = `[${END_SIGNS}${LIST_SIGNS}]`

/** More step numbers that share the label's last word: the "2、3步" of "第1步、2、3步". */
const MORE_NUMBERS = `${number}(?:[${LIST_SIGNS}]${number})*${space}${wordPattern(
  ordinals.map(([, after]) => after),
)}`

/**
 * What must follow a label for it to be one. Without a sign or a space, or
 * with a sign that leads to another step's number, it is part of the
 * sentence: "步骤1的面团", "第1步、第2步的材料".
 */
const labelEnd = (anotherNumber: string) =>
  `(?:${[
    `\\s*[${END_SIGNS}]\\s*`,
    `\\s*[${LIST_SIGNS}](?!${anotherNumber}|\\s*${UNSPACED_STEP_LABEL})\\s*`,
    `\\s+(?!\\s|${wordPattern(STEP_REFERENCE_WORDS.flat())})`,
  ].join('|')})`

/**
 * Pattern source for an unspaced label that divides from the step's text. Any
 * digit after the sign can continue "步骤1、2", but "第2步" has closed its
 * number, so in "第2步，200克面粉" the digit starts the text.
 */
export const LEADING_UNSPACED_STEP_LABEL = `(?:${NUMBER_LAST}${labelEnd(DIGIT)}|${NUMBER_INSIDE}${labelEnd(MORE_NUMBERS)})`
