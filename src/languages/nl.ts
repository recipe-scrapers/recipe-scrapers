import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dagen', 'dag'],
  hours: ['uur'],
  minutes: ['minuten', 'minuut'],
  seconds: ['seconden'],
  joiners: ['en'],
  halves: ['half', 'een half'],
}

export const rangeWords: RangeWords = ['tot', 'of']

export const yieldWords: YieldWords = {
  servings: ['personen', 'porties'],
  serving: ['persoon', 'portie', 'pers'],
  connectors: ['voor', 'per', 'van', 'met', 'en'],
  items: ['stuks', 'stuk'],
}

export const stepLabelWords: StepLabelWords = ['stap', 'fase']
