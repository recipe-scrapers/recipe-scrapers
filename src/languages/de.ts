import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['tage', 'tag'],
  hours: ['stunden', 'stunde', 'std'],
  minutes: ['minuten'],
  seconds: ['sekunden', 'sekunde'],
  joiners: ['und'],
}

export const rangeWords: RangeWords = ['bis', 'oder']

export const yieldWords: YieldWords = {
  servings: ['portionen', 'personen'],
  serving: ['portion', 'person'],
  items: ['stück'],
}

export const stepLabelWords: StepLabelWords = ['schritt']
