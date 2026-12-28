import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dager', 'dag'],
  hours: ['timer', 'time'],
  minutes: ['minutter', 'minutt'],
  seconds: ['sekunder'],
  joiners: ['og'],
  halves: ['halv', 'en halv'],
}

export const rangeWords: RangeWords = ['til', 'eller']

export const yieldWords: YieldWords = {
  servings: ['porsjoner', 'personer'],
  serving: ['porsjon', 'person'],
  connectors: ['til', 'for', 'per', 'med', 'og'],
  items: ['stykker', 'stk'],
}

export const stepLabelWords: StepLabelWords = ['trinn', 'steg']
