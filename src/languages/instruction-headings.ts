import { instructionHeadingWords as en } from './en'
import { instructionPhraseWords as ko } from './ko'
import type { InstructionHeadingWords } from './types'
import { instructionPhraseWords as vi } from './vi'
import { instructionHeadingWords as zh } from './zh'

/** The instruction headings of every language that has them. */
export const INSTRUCTION_HEADING_WORDS: readonly InstructionHeadingWords[] = [en, zh]

/** Those that need a colon or a line break after them, of every language that has them. */
export const INSTRUCTION_PHRASE_WORDS: readonly InstructionHeadingWords[] = [ko, vi]
