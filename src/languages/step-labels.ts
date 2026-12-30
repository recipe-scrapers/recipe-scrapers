import { stepLabelWords as da } from './da'
import { stepLabelWords as de } from './de'
import { stepLabelWords as el } from './el'
import { stepLabelWords as en } from './en'
import { stepLabelWords as es } from './es'
import { stepLabelWords as fi } from './fi'
import { stepLabelWords as fr } from './fr'
import { stepCounterWords as huCounters } from './hu'
import { stepLabelWords as it } from './it'
import { stepCounterWords as koCounters } from './ko'
import { stepLabelWords as nl } from './nl'
import { stepLabelWords as no } from './no'
import { stepLabelWords as pl } from './pl'
import { stepLabelWords as pt } from './pt'
import { stepLabelWords as ru } from './ru'
import { stepLabelWords as sk } from './sk'
import { stepLabelWords as sv } from './sv'
import type {
  StepCounterWords,
  StepLabelWords,
  StepOrdinalWords,
  StepReferenceWords,
} from './types'
import { stepLabelWords as vi } from './vi'
import {
  stepLabelWords as zh,
  stepOrdinalWords as zhOrdinals,
  stepReferenceWords as zhReferences,
} from './zh'

/** The Step Label words of every language that has them. */
export const STEP_LABEL_WORDS: readonly StepLabelWords[] = [
  en,
  de,
  nl,
  fr,
  it,
  es,
  pt,
  sv,
  da,
  no,
  fi,
  sk,
  zh,
  vi,
  pl,
  el,
  ru,
]

/** The Step Label words that go around the number, of every language that has them. */
export const STEP_ORDINAL_WORDS: readonly StepOrdinalWords[] = [zhOrdinals]

/** The Step Label words that go after the number, of every language that has them. */
export const STEP_COUNTER_WORDS: readonly StepCounterWords[] = [koCounters, huCounters]

/** The words that show a Step Label's number is part of a sentence, of every language that has them. */
export const STEP_REFERENCE_WORDS: readonly StepReferenceWords[] = [zhReferences]
