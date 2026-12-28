import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dagen', 'dag'],
  hours: ['uur'],
  minutes: ['minuten', 'minuut'],
  seconds: ['seconden'],
  fillers: ['en', 'ongeveer', 'circa'],
}

export const rangeWords: RangeWords = ['tot']

export const yieldWords: YieldWords = {
  servings: ['personen', 'persoon', 'porties', 'portie'],
  items: ['stuks', 'stuk'],
}

export const stepLabelWords: StepLabelWords = ['stap', 'fase']
