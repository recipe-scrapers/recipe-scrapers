import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dage', 'dag'],
  hours: ['timer', 'time'],
  minutes: ['minutter'],
  seconds: ['sekunder'],
  fillers: ['og', 'ca', 'cirka'],
}

export const rangeWords: RangeWords = ['til']

export const yieldWords: YieldWords = {
  servings: ['portioner', 'portion', 'personer', 'person'],
  items: ['stykker', 'stk'],
}

export const stepLabelWords: StepLabelWords = ['trin']
