import type { DurationWords, RangeWords, StepLabelWords, YieldWords } from './types'

export const durationWords: DurationWords = {
  days: ['jours', 'jour'],
  hours: ['heures', 'heure'],
  minutes: ['minutes', 'minute'],
  seconds: ['secondes'],
  joiners: ['et'],
  halves: ['demie', 'demi'],
}

export const rangeWords: RangeWords = ['à', 'ou']

export const yieldWords: YieldWords = {
  servings: ['personnes', 'portions', 'parts'],
  serving: ['personne', 'portion', 'part', 'pers'],
  connectors: ['pour', 'par', 'de', 'avec', 'et'],
  items: ['pièces', 'pièce'],
}

export const stepLabelWords: StepLabelWords = ['étape', 'etape']
