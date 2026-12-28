import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['giorni', 'giorno'],
  hours: ['ore', 'ora'],
  minutes: ['minuti', 'minuto'],
  seconds: ['secondi'],
  fillers: ['e', 'circa'],
}

export const rangeWords: RangeWords = ['a']

export const yieldWords: YieldWords = {
  servings: ['porzioni', 'porzione', 'persone', 'persona'],
  items: ['pezzi', 'pezzo'],
}

export const stepLabelWords: StepLabelWords = ['passo']
