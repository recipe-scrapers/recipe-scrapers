import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dias', 'dia'],
  hours: ['horas', 'hora'],
  minutes: ['minutos', 'minuto'],
  seconds: ['segundos'],
  joiners: ['e'],
}

export const rangeWords: RangeWords = ['a', 'ou']

export const yieldWords: YieldWords = {
  servings: ['porções', 'pessoas'],
  serving: ['porção', 'pessoa'],
  items: ['unidades', 'unidade'],
}

export const stepLabelWords: StepLabelWords = ['passo']
