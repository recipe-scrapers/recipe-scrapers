import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dagar', 'dag'],
  hours: ['timmar', 'timme'],
  minutes: ['minuter'],
  seconds: ['sekunder'],
  joiners: ['och'],
}

export const rangeWords: RangeWords = ['till', 'eller']

export const yieldWords: YieldWords = {
  servings: ['portioner', 'personer'],
  serving: ['portion', 'port', 'person'],
  items: ['stycken', 'styck', 'st'],
}

export const stepLabelWords: StepLabelWords = ['steg']
