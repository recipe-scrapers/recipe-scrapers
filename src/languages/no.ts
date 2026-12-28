import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dager', 'dag'],
  hours: ['timer', 'time'],
  minutes: ['minutter', 'minutt'],
  seconds: ['sekunder'],
  fillers: ['og', 'ca', 'cirka'],
}

export const rangeWords: RangeWords = ['til']

export const yieldWords: YieldWords = {
  servings: ['porsjoner', 'porsjon', 'personer', 'person'],
  items: ['stykker', 'stk'],
}

export const stepLabelWords: StepLabelWords = ['trinn', 'steg']
