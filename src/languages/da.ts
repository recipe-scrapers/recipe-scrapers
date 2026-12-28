import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dage', 'dag'],
  hours: ['timer', 'time'],
  minutes: ['minutter'],
  seconds: ['sekunder'],
  joiners: ['og'],
  halves: ['halv', 'en halv'],
}

export const rangeWords: RangeWords = ['til', 'eller']

export const yieldWords: YieldWords = {
  servings: ['portioner', 'personer'],
  serving: ['portion', 'person'],
  connectors: ['til', 'for', 'per', 'med', 'og'],
  items: ['stykker', 'stk'],
}

export const stepLabelWords: StepLabelWords = ['trin']
