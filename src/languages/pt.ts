import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['dias', 'dia'],
  hours: ['horas', 'hora'],
  minutes: ['minutos', 'minuto'],
  seconds: ['segundos'],
  fillers: ['e', 'cerca de'],
}

export const rangeWords: RangeWords = ['a']

export const yieldWords: YieldWords = {
  servings: ['porções', 'porção', 'pessoas', 'pessoa'],
  items: ['unidades', 'unidade'],
}

export const stepLabelWords: StepLabelWords = ['passo']
