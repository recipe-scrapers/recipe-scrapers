import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['giorni', 'giorno'],
  hours: ['ore', 'ora'],
  minutes: ['minuti', 'minuto'],
  seconds: ['secondi'],
  joiners: ['e'],
}

export const rangeWords: RangeWords = ['a', 'o']

export const yieldWords: YieldWords = {
  servings: ['porzioni', 'persone'],
  serving: ['porzione', 'persona'],
  items: ['pezzi', 'pezzo'],
}

export const stepLabelWords: StepLabelWords = ['passo']
