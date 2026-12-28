import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['días', 'dias', 'día', 'dia'],
  hours: ['horas', 'hora'],
  minutes: ['minutos', 'minuto'],
  seconds: ['segundos'],
  joiners: ['y'],
  halves: ['media', 'medio'],
}

export const rangeWords: RangeWords = ['a', 'o']

export const yieldWords: YieldWords = {
  servings: ['porciones', 'raciones', 'personas', 'comensales'],
  serving: ['porción', 'ración', 'persona'],
  connectors: ['para', 'por', 'de', 'con', 'y'],
  items: ['unidades', 'unidad', 'piezas', 'pieza'],
}

export const stepLabelWords: StepLabelWords = ['paso']
