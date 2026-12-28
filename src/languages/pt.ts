import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dias', 'dia'],
  hours: ['horas', 'hora'],
  minutes: ['minutos', 'minuto'],
  seconds: ['segundos'],
  joiners: ['e'],
  halves: ['meia', 'meio'],
}

export const rangeWords: RangeWords = ['a', 'ou']

export const yieldWords: YieldWords = {
  servings: ['porções', 'pessoas'],
  serving: ['porção', 'pessoa'],
  connectors: ['para', 'por', 'de', 'com', 'e'],
  items: ['unidades', 'unidade'],
}

export const stepLabelWords: StepLabelWords = ['passo']
