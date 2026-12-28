import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['días', 'dias', 'día', 'dia'],
  hours: ['horas', 'hora'],
  minutes: ['minutos', 'minuto'],
  seconds: ['segundos'],
  fillers: ['y'],
}

export const rangeWords: RangeWords = ['a']

export const yieldWords: YieldWords = {
  servings: ['porciones', 'porción', 'raciones', 'ración', 'personas', 'persona', 'comensales'],
  items: ['unidades', 'unidad', 'piezas', 'pieza'],
}

export const stepLabelWords: StepLabelWords = ['paso']
