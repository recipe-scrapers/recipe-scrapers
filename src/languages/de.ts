import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['tage', 'tag'],
  hours: ['stunden', 'stunde', 'std'],
  minutes: ['minuten'],
  seconds: ['sekunden', 'sekunde'],
  fillers: ['und', 'ca', 'circa', 'etwa'],
}

export const rangeWords: RangeWords = ['bis']

export const yieldWords: YieldWords = {
  servings: ['portionen', 'portion', 'personen', 'person'],
  items: ['stück'],
}

export const stepLabelWords: StepLabelWords = ['schritt']
