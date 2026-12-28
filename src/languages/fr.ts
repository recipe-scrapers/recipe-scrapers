import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['jours', 'jour'],
  hours: ['heures', 'heure'],
  minutes: ['minutes', 'minute'],
  seconds: ['secondes'],
  fillers: ['et', 'environ'],
}

export const rangeWords: RangeWords = ['à']

export const yieldWords: YieldWords = {
  servings: ['personnes', 'personne', 'portions', 'portion', 'parts', 'part'],
  items: ['pièces', 'pièce'],
}

export const stepLabelWords: StepLabelWords = ['étape', 'etape']
