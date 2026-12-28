import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dagar', 'dag'],
  hours: ['timmar', 'timme'],
  minutes: ['minuter'],
  seconds: ['sekunder'],
  fillers: ['och', 'ca', 'cirka'],
}

export const rangeWords: RangeWords = ['till']

export const yieldWords: YieldWords = {
  servings: ['portioner', 'portion', 'port', 'personer', 'person'],
  items: ['stycken', 'styck', 'st'],
}

export const stepLabelWords: StepLabelWords = ['steg']
